// Client-side WebGPU / WebAssembly Whisper Worker (100% Free, Zero API Keys, Zero Android Mic Conflict)
// - For Thai ("th"): Uses Mahidol University's Thonburian Distil-Whisper Thai Small ONNX
//   (`2nuttertools/distill-whisper-th-small`, WER 11.23% on Common Voice 13 Thai, 4 decoder layers = 3x faster!)
//   with fallback to `phagehunter/whisper-th-small-onnx` (WER 13.1%) and `onnx-community/whisper-base`.
// - For other 12 languages: Uses `onnx-community/whisper-base` with fallback to `onnx-community/whisper-tiny`.

const TRANSFORMERS_CDN =
  "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.min.js";

const WHISPER_LANG_MAP = {
  en: "english",
  th: "thai",
  "zh-CN": "chinese",
  "zh-TW": "chinese",
  ja: "japanese",
  ko: "korean",
  ar: "arabic",
  de: "german",
  fr: "french",
  es: "spanish",
  it: "italian",
  ru: "russian",
  id: "indonesian",
};

// Only filter genuine silence/subtitle artifacts (NEVER filter real polite speech like "ขอบคุณค่ะ"!)
const HALLUCINATION_REGEX =
  /^(\.{1,}|…+|[\s\-_,!?~]+|\[.*\]|\(.*\)|♪.*♪|thank you\.?|thanks for watching\.?|subtitles? by.*|amara\.org.*|mbc.*|ขอบคุณที่รับชม.*|โปรดติดตามตอนต่อไป.*|ซับไตเติ้ล.*)$/i;

const REPEATED_GARBAGE_REGEX = /(.)\1{6,}/;

let activeProfile = null; // "th" | "multi"
let activeModelId = null;
let transcriber = null;
let loadPromise = null;
let busy = false;
const pendingQueue = [];

async function canUseWebGPU() {
  try {
    if (typeof navigator === "undefined" || !("gpu" in navigator)) {
      return false;
    }
    const adapter = await navigator.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

function getProfileForLang(lang) {
  return lang === "th" ? "th" : "multi";
}

async function loadCandidate(pipeline, modelId, optionsList, progressCallback) {
  let lastErr = null;
  for (const opts of optionsList) {
    try {
      const pipe = await pipeline("automatic-speech-recognition", modelId, {
        ...opts,
        progress_callback: progressCallback,
      });
      return pipe;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error(`Failed to load ${modelId}`);
}

async function ensureModelLoaded(language = "en") {
  const desiredProfile = getProfileForLang(language);

  if (transcriber && activeProfile === desiredProfile) {
    return transcriber;
  }
  if (loadPromise && activeProfile === desiredProfile) {
    return loadPromise;
  }

  activeProfile = desiredProfile;
  transcriber = null;

  loadPromise = (async () => {
    self.postMessage({
      type: "status",
      status: "loading",
      progress: 5,
      profile: desiredProfile,
    });

    const { pipeline, env } = await import(TRANSFORMERS_CDN);
    env.allowLocalModels = false;
    env.useBrowserCache = true;

    const webgpuAvailable = await canUseWebGPU();

    // Smooth monotonic download progress across multiple ONNX files (encoder + decoder)
    const fileProgress = new Map();
    const progressCallback = (info) => {
      if (!info) return;
      if (info.file && typeof info.progress === "number") {
        fileProgress.set(info.file, info.progress);
        let sum = 0;
        for (const val of fileProgress.values()) sum += val;
        const avg = Math.round(sum / fileProgress.size);
        self.postMessage({
          type: "status",
          status: "loading",
          progress: Math.min(99, Math.max(5, avg)),
          profile: desiredProfile,
        });
      } else if (typeof info.progress === "number") {
        self.postMessage({
          type: "status",
          status: "loading",
          progress: Math.min(99, Math.max(5, Math.round(info.progress))),
          profile: desiredProfile,
        });
      }
    };

    const candidates =
      desiredProfile === "th"
        ? [
            {
              // Mahidol University Thonburian Distil-Whisper Thai Small (WER 11.23%, 4 decoder layers = fast & accurate!)
              id: "2nuttertools/distill-whisper-th-small",
              options: webgpuAvailable
                ? [
                    { dtype: "q4", device: "webgpu" },
                    { dtype: "q8", device: "wasm" },
                    { dtype: "q4", device: "wasm" },
                  ]
                : [
                    { dtype: "q8", device: "wasm" },
                    { dtype: "q4", device: "wasm" },
                  ],
            },
            {
              // Mahidol University Thonburian Whisper Small Combined (WER 13.1%)
              id: "phagehunter/whisper-th-small-onnx",
              options: webgpuAvailable
                ? [
                    { dtype: "q4", device: "webgpu" },
                    { dtype: "q8", device: "wasm" },
                  ]
                : [
                    { dtype: "q8", device: "wasm" },
                    { dtype: "q4", device: "wasm" },
                  ],
            },
            {
              // Multilingual fallback
              id: "onnx-community/whisper-base",
              options: [{ dtype: "q8", device: "wasm" }],
            },
          ]
        : [
            {
              // Multilingual Whisper Base (dramatically higher accuracy than whisper-tiny across EN/ZH/JA/KO/EU)
              id: "onnx-community/whisper-base",
              options: webgpuAvailable
                ? [
                    {
                      dtype: {
                        encoder_model: "fp32",
                        decoder_model_merged: "q4",
                      },
                      device: "webgpu",
                    },
                    { dtype: "q8", device: "wasm" },
                  ]
                : [{ dtype: "q8", device: "wasm" }],
            },
            {
              id: "onnx-community/whisper-tiny",
              options: [{ dtype: "q8", device: "wasm" }],
            },
          ];

    let loadedPipe = null;
    let lastError = null;
    for (const candidate of candidates) {
      try {
        fileProgress.clear();
        loadedPipe = await loadCandidate(
          pipeline,
          candidate.id,
          candidate.options,
          progressCallback
        );
        activeModelId = candidate.id;
        break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!loadedPipe) {
      throw lastError || new Error("Unable to load Whisper speech model");
    }

    transcriber = loadedPipe;
    self.postMessage({
      type: "status",
      status: "ready",
      progress: 100,
      profile: desiredProfile,
      modelId: activeModelId,
    });
    return transcriber;
  })().catch((err) => {
    loadPromise = null;
    transcriber = null;
    self.postMessage({
      type: "status",
      status: "error",
      error: String(err?.message || err || "Failed to load Whisper model"),
    });
    throw err;
  });

  return loadPromise;
}

function cleanTranscriptText(raw, lang) {
  if (!raw) return "";
  let text = String(raw)
    .replace(/<\|[^|]+\|>/g, "") // Strip any leaked Whisper special tokens
    .replace(/\s+/g, " ")
    .trim();

  if (lang === "th") {
    // Collapse unnatural spaces between Thai characters if a model inserts them
    text = text.replace(/([\u0E00-\u0E7F])\s+([\u0E31\u0E34-\u0E3A\u0E47-\u0E4E])/g, "$1$2");
  }
  return text.trim();
}

async function runInference(model, audio, language) {
  const whisperLang = WHISPER_LANG_MAP[language] || "english";
  // Single-pass greedy decoding (NO chunk_length_s / stride_length_s on short 0.5-5s clips!)
  // Prevents chopping short words like "สวัสดี" and eliminates random sampling drift.
  const baseOpts = {
    language: whisperLang,
    task: "transcribe",
    return_timestamps: false,
    temperature: 0,
    no_repeat_ngram_size: 3,
    condition_on_previous_text: false,
  };

  try {
    return await model(audio, baseOpts);
  } catch {
    // Some fine-tuned single-language checkpoints bake forced_decoder_ids in config
    return await model(audio, {
      return_timestamps: false,
      temperature: 0,
      no_repeat_ngram_size: 3,
    });
  }
}

async function processQueue() {
  if (busy || pendingQueue.length === 0) return;
  busy = true;

  // Keep only the latest 2 speech buffers so live captions never fall behind
  while (pendingQueue.length > 2) {
    pendingQueue.shift();
  }

  const job = pendingQueue.shift();
  try {
    const model = await ensureModelLoaded(job.language);
    if (!model || !job?.audio?.length) return;

    const result = await runInference(model, job.audio, job.language);
    const rawText = cleanTranscriptText(
      Array.isArray(result) ? result[0]?.text : result?.text,
      job.language
    );

    if (
      rawText &&
      rawText.length >= 2 &&
      !HALLUCINATION_REGEX.test(rawText) &&
      !REPEATED_GARBAGE_REGEX.test(rawText)
    ) {
      self.postMessage({
        type: "transcript",
        requestId: job.requestId,
        text: rawText,
        language: job.language,
        modelId: activeModelId,
      });
    }
  } catch (err) {
    self.postMessage({
      type: "transcript-error",
      requestId: job?.requestId,
      error: String(err?.message || err || "Transcription failed"),
    });
  } finally {
    busy = false;
    if (pendingQueue.length > 0) {
      void processQueue();
    }
  }
}

self.addEventListener("message", (event) => {
  const data = event.data || {};

  if (data.type === "warmup") {
    void ensureModelLoaded(data.language || "en").catch(() => {});
    return;
  }

  if (data.type === "reset") {
    pendingQueue.length = 0;
    return;
  }

  if (data.type === "transcribe" && data.audio) {
    pendingQueue.push({
      requestId: data.requestId || Date.now(),
      audio: data.audio,
      language: data.language || "en",
    });
    void processQueue();
  }
});
