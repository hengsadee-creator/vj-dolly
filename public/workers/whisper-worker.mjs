// Client-side WebAssembly Whisper Worker (100% Free, Zero API Keys, Zero Android Mic Conflict)
// Runs completely off the main thread so WebRTC video stays smooth at 60fps.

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

const HALLUCINATION_REGEX =
  /^(\.{1,}|\[.*\]|\(.*\)|♪.*♪|thank you\.?|thanks for watching\.?|bye\.?|you\.?|subtitle.*|amara\.org|mbc.*|ขอบคุณครับ\.?|ขอบคุณค่ะ\.?)$/i;

let transcriber = null;
let loadPromise = null;
let busy = false;
const pendingQueue = [];

async function ensureModelLoaded() {
  if (transcriber) return transcriber;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    self.postMessage({ type: "status", status: "loading", progress: 5 });

    const { pipeline, env } = await import(TRANSFORMERS_CDN);
    env.allowLocalModels = false;
    env.useBrowserCache = true;

    const progressCallback = (info) => {
      if (info && typeof info.progress === "number") {
        self.postMessage({
          type: "status",
          status: "loading",
          progress: Math.min(99, Math.max(5, Math.round(info.progress))),
        });
      }
    };

    try {
      transcriber = await pipeline(
        "automatic-speech-recognition",
        "onnx-community/whisper-tiny",
        {
          dtype: "q8",
          device: "wasm",
          progress_callback: progressCallback,
        }
      );
    } catch {
      // Automatic fallback to Xenova/whisper-tiny quantized weights
      transcriber = await pipeline(
        "automatic-speech-recognition",
        "Xenova/whisper-tiny",
        {
          dtype: "q8",
          device: "wasm",
          progress_callback: progressCallback,
        }
      );
    }

    self.postMessage({ type: "status", status: "ready", progress: 100 });
    return transcriber;
  })().catch((err) => {
    loadPromise = null;
    self.postMessage({
      type: "status",
      status: "error",
      error: String(err?.message || err || "Failed to load Whisper model"),
    });
    throw err;
  });

  return loadPromise;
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
    const model = await ensureModelLoaded();
    if (!model || !job?.audio?.length) return;

    const whisperLang = WHISPER_LANG_MAP[job.language] || "english";
    const result = await model(job.audio, {
      language: whisperLang,
      task: "transcribe",
      chunk_length_s: 15,
      stride_length_s: 2,
      return_timestamps: false,
    });

    const rawText = (
      Array.isArray(result) ? result[0]?.text : result?.text
    )?.trim();

    if (
      rawText &&
      rawText.length >= 2 &&
      !HALLUCINATION_REGEX.test(rawText)
    ) {
      self.postMessage({
        type: "transcript",
        requestId: job.requestId,
        text: rawText,
        language: job.language,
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
    void ensureModelLoaded().catch(() => {});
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
