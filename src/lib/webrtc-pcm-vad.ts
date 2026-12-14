/**
 * Zero-Mic-Conflict WebRTC Audio Stream PCM Extractor + Voice Activity Detection (VAD).
 * Taps directly into the already-active WebRTC `localStream` inside browser memory
 * via AudioContext -> resamples to 16kHz mono Float32Array -> flushes speech segments
 * immediately on 0.8s silence or 3.5s max duration.
 */

const TARGET_SAMPLE_RATE = 16000;
const VAD_RMS_THRESHOLD = 0.015;
const SILENCE_FLUSH_MS = 800; // Flush immediately after 0.8s of silence
const MIN_SPEECH_MS = 450; // Ignore tiny accidental clicks/pops
const MAX_SPEECH_MS = 3500; // Cap continuous speech segments at 3.5s (2.5-4s target)
const PRE_ROLL_MS = 250; // Keep 250ms before speech onset so first syllable is preserved

function downsampleTo16k(
  input: Float32Array,
  inputSampleRate: number
): Float32Array {
  if (inputSampleRate === TARGET_SAMPLE_RATE) {
    return new Float32Array(input);
  }
  const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const result = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i += 1) {
    const srcIdx = i * ratio;
    const low = Math.floor(srcIdx);
    const high = Math.min(input.length - 1, low + 1);
    const frac = srcIdx - low;
    result[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return result;
}

function concatFloat32(chunks: Float32Array[]): Float32Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export interface WebRtcPcmVadHandle {
  stop: () => void;
}

export function startWebRtcPcmVad(options: {
  stream: MediaStream;
  onSpeechSegment: (pcm16k: Float32Array) => void;
  onVoiceActivityChange?: (active: boolean) => void;
}): WebRtcPcmVadHandle {
  const audioTracks = options.stream.getAudioTracks();
  if (!audioTracks.length || typeof window === "undefined") {
    return { stop: () => {} };
  }

  const AudioCtxCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtxCtor) {
    return { stop: () => {} };
  }

  let stopped = false;
  const audioCtx = new AudioCtxCtor();
  const audioOnlyStream = new MediaStream(audioTracks);
  const source = audioCtx.createMediaStreamSource(audioOnlyStream);
  const processor = audioCtx.createScriptProcessor(4096, 1, 1);
  // Zero-gain sink keeps ScriptProcessor ticking with zero speaker echo
  const silentGain = audioCtx.createGain();
  silentGain.gain.value = 0;

  const preRollMaxSamples = Math.floor((TARGET_SAMPLE_RATE * PRE_ROLL_MS) / 1000);
  const minSpeechSamples = Math.floor((TARGET_SAMPLE_RATE * MIN_SPEECH_MS) / 1000);
  const maxSpeechSamples = Math.floor((TARGET_SAMPLE_RATE * MAX_SPEECH_MS) / 1000);

  const preRollChunks: Float32Array[] = [];
  let preRollSamples = 0;
  let speechChunks: Float32Array[] = [];
  let speechSamples = 0;
  let speaking = false;
  let silenceAccumMs = 0;

  const flushSpeechBuffer = () => {
    if (speechSamples >= minSpeechSamples && speechChunks.length > 0) {
      const merged = concatFloat32(speechChunks);
      options.onSpeechSegment(merged);
    }
    speechChunks = [];
    speechSamples = 0;
    speaking = false;
    silenceAccumMs = 0;
    options.onVoiceActivityChange?.(false);
  };

  processor.onaudioprocess = (ev) => {
    if (stopped) return;
    const trackEnabled = audioTracks.some(
      (t) => t.readyState === "live" && t.enabled
    );
    if (!trackEnabled) {
      if (speaking) flushSpeechBuffer();
      return;
    }

    const inputData = ev.inputBuffer.getChannelData(0);
    let sumSq = 0;
    for (let i = 0; i < inputData.length; i += 1) {
      sumSq += inputData[i] * inputData[i];
    }
    const rms = Math.sqrt(sumSq / inputData.length);
    const frameMs = (inputData.length / audioCtx.sampleRate) * 1000;
    const pcm16k = downsampleTo16k(inputData, audioCtx.sampleRate);

    if (rms >= VAD_RMS_THRESHOLD) {
      if (!speaking) {
        speaking = true;
        options.onVoiceActivityChange?.(true);
        // Prepend pre-roll so the beginning of the spoken word is intact
        if (preRollChunks.length > 0) {
          speechChunks = [...preRollChunks];
          speechSamples = preRollSamples;
        }
      }
      silenceAccumMs = 0;
      speechChunks.push(pcm16k);
      speechSamples += pcm16k.length;

      if (speechSamples >= maxSpeechSamples) {
        flushSpeechBuffer();
      }
    } else if (speaking) {
      // Keep trailing frames during short pause until 0.8s silence threshold
      speechChunks.push(pcm16k);
      speechSamples += pcm16k.length;
      silenceAccumMs += frameMs;

      if (silenceAccumMs >= SILENCE_FLUSH_MS || speechSamples >= maxSpeechSamples) {
        flushSpeechBuffer();
      }
    } else {
      // Maintain rolling pre-roll buffer while idle
      preRollChunks.push(pcm16k);
      preRollSamples += pcm16k.length;
      while (preRollSamples > preRollMaxSamples && preRollChunks.length > 1) {
        const removed = preRollChunks.shift();
        if (removed) preRollSamples -= removed.length;
      }
    }
  };

  source.connect(processor);
  processor.connect(silentGain);
  silentGain.connect(audioCtx.destination);

  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }

  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      options.onVoiceActivityChange?.(false);
      try {
        processor.disconnect();
        source.disconnect();
        silentGain.disconnect();
      } catch {
        // Ignore
      }
      void audioCtx.close().catch(() => {});
    },
  };
}
