/**
 * Zero-Mic-Conflict WebRTC Audio Stream PCM Extractor + Voice Activity Detection (VAD).
 * Taps directly into the already-active WebRTC `localStream` inside browser memory
 * via AudioContext -> anti-aliased box-filter downsample to 16kHz mono Float32Array ->
 * DC removal + gentle peak normalization + 300ms start/end silence padding so Thai
 * consonants/tones (e.g. "สวัสดี") are crystal clear for Whisper.
 */

const TARGET_SAMPLE_RATE = 16000;
const VAD_RMS_THRESHOLD = 0.014;
const MIN_PEAK_FOR_SPEECH = 0.032; // Reject faint room/fan hiss before Whisper ever sees it
const SILENCE_FLUSH_MS = 850; // Flush cleanly 0.85s after finishing a phrase
const MIN_SPEECH_MS = 380; // Capture short words ("สวัสดี", "ใช่", "ขอบคุณ") reliably
const MAX_SPEECH_MS = 5000; // Allow natural 5s Thai sentences without mid-word chopping
const PRE_ROLL_MS = 400; // Preserve soft leading Thai syllables ("สะ-", "ข-", "พ-")
const EDGE_PAD_MS = 300; // Pad 300ms silence before & after clip for optimal Whisper mel framing

/**
 * Anti-aliased box-filter decimation to 16kHz.
 * Unlike point-sampling/linear interpolation, averaging each source bin suppresses
 * aliasing distortion on high-frequency Thai sibilants (ส, ซ, ช, ฟ).
 */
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

  if (ratio > 1) {
    for (let i = 0; i < outputLength; i += 1) {
      const start = Math.floor(i * ratio);
      const end = Math.min(input.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
      let sum = 0;
      for (let j = start; j < end; j += 1) {
        sum += input[j];
      }
      result[i] = sum / (end - start);
    }
    return result;
  }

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

/**
 * Removes mobile mic DC bias, normalizes quiet speech gently toward -1.5 dBFS (0.85 peak),
 * and wraps the utterance with 300ms zero-silence padding at both ends.
 */
function prepareWhisperSegment(raw: Float32Array): Float32Array | null {
  if (raw.length === 0) return null;

  // 1. Remove DC offset
  let mean = 0;
  for (let i = 0; i < raw.length; i += 1) {
    mean += raw[i];
  }
  mean /= raw.length;

  // 2. Measure peak amplitude after DC removal
  let peak = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const abs = Math.abs(raw[i] - mean);
    if (abs > peak) peak = abs;
  }
  if (peak < MIN_PEAK_FOR_SPEECH) {
    return null;
  }

  // 3. Gentle gain normalization (capped at 7.5x so background noise is never over-amplified)
  const targetPeak = 0.85;
  const gain = peak < targetPeak ? Math.min(7.5, targetPeak / peak) : targetPeak / peak;

  const padSamples = Math.floor((TARGET_SAMPLE_RATE * EDGE_PAD_MS) / 1000);
  const out = new Float32Array(raw.length + padSamples * 2);
  for (let i = 0; i < raw.length; i += 1) {
    const sample = (raw[i] - mean) * gain;
    out[padSamples + i] = sample > 1 ? 1 : sample < -1 ? -1 : sample;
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
  let voicedFrameCount = 0;
  let speaking = false;
  let silenceAccumMs = 0;

  const flushSpeechBuffer = () => {
    if (
      voicedFrameCount >= 2 &&
      speechSamples >= minSpeechSamples &&
      speechChunks.length > 0
    ) {
      const merged = concatFloat32(speechChunks);
      const prepared = prepareWhisperSegment(merged);
      if (prepared) {
        options.onSpeechSegment(prepared);
      }
    }
    speechChunks = [];
    speechSamples = 0;
    voicedFrameCount = 0;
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
      voicedFrameCount += 1;
      silenceAccumMs = 0;
      speechChunks.push(pcm16k);
      speechSamples += pcm16k.length;

      if (speechSamples >= maxSpeechSamples) {
        flushSpeechBuffer();
      }
    } else if (speaking) {
      // Keep trailing frames during short pause until silence threshold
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
