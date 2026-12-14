import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import { verifyAdminPin, type LiveCallSubtitle } from "@/lib/chat-store";
import {
  appendEphemeralSubtitle,
  SAFE_ROOM_ID,
} from "@/lib/ephemeral-call-rooms";
import { translateText } from "@/lib/translate";

export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB safety cap per chunk

const LANG_NAME_MAP: Record<SupportedLang, string> = {
  en: "English",
  th: "Thai",
  "zh-CN": "Simplified Chinese",
  "zh-TW": "Traditional Chinese",
  ja: "Japanese",
  ko: "Korean",
  ar: "Arabic",
  de: "German",
  fr: "French",
  es: "Spanish",
  it: "Italian",
  ru: "Russian",
  id: "Indonesian",
};

const WHISPER_LANG_MAP: Record<SupportedLang, string> = {
  en: "en",
  th: "th",
  "zh-CN": "zh",
  "zh-TW": "zh",
  ja: "ja",
  ko: "ko",
  ar: "ar",
  de: "de",
  fr: "fr",
  es: "es",
  it: "it",
  ru: "ru",
  id: "id",
};

const VALID_LANGS = new Set<string>(Object.keys(LANG_NAME_MAP));

function normalizeLang(raw: string | null, fallback: SupportedLang): SupportedLang {
  if (raw && VALID_LANGS.has(raw)) return raw as SupportedLang;
  return fallback;
}

// Common Whisper silence hallucinations to drop cleanly
const NOISE_ONLY_REGEX =
  /^(\.{1,}|\[.*\]|\(.*\)|thank you\.?|thanks for watching\.?|bye\.?|you\.?|mbc|subtitles by.*|amara\.org)$/i;

async function transcribeWithGemini(options: {
  apiKey: string;
  audioBase64: string;
  mimeType: string;
  sourceLang: SupportedLang;
  targetLang: SupportedLang;
}): Promise<{ originalText: string; translatedText: string } | null> {
  const srcName = LANG_NAME_MAP[options.sourceLang];
  const tgtName = LANG_NAME_MAP[options.targetLang];
  const sameLang = options.sourceLang === options.targetLang;

  const prompt = sameLang
    ? `Listen carefully to this short voice clip spoken in ${srcName}. Transcribe ONLY actual human speech verbatim in ${srcName}. If there is only silence, background noise, breathing, or unintelligible audio, return {"originalText":"","translatedText":""}. Otherwise return valid JSON: {"originalText":"<exact transcript>","translatedText":"<exact transcript>"}.`
    : `Listen carefully to this short voice clip spoken in ${srcName}. Transcribe ONLY actual human speech verbatim in ${srcName}, and translate it naturally and accurately into ${tgtName}. If there is only silence, background noise, breathing, or unintelligible audio, return {"originalText":"","translatedText":""}. Otherwise return valid JSON: {"originalText":"<transcript in ${srcName}>","translatedText":"<natural translation in ${tgtName}>"}.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      options.apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: options.mimeType,
                  data: options.audioBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
      cache: "no-store",
    }
  );

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!rawText) return null;

  try {
    const parsed = JSON.parse(rawText) as {
      originalText?: string;
      translatedText?: string;
    };
    const originalText = (parsed.originalText ?? "").trim();
    const translatedText = (parsed.translatedText ?? originalText).trim();
    return { originalText, translatedText };
  } catch {
    return null;
  }
}

async function transcribeWithWhisperEndpoint(options: {
  endpoint: string;
  apiKey: string;
  model: string;
  audioBuffer: Buffer;
  mimeType: string;
  sourceLang: SupportedLang;
}): Promise<string | null> {
  const ext = options.mimeType.includes("mp4")
    ? "mp4"
    : options.mimeType.includes("ogg")
      ? "ogg"
      : options.mimeType.includes("wav")
        ? "wav"
        : "webm";

  const form = new FormData();
  const blob = new Blob([new Uint8Array(options.audioBuffer)], {
    type: options.mimeType,
  });
  form.append("file", blob, `chunk.${ext}`);
  form.append("model", options.model);
  form.append("language", WHISPER_LANG_MAP[options.sourceLang] ?? "en");
  form.append("response_format", "json");

  const res = await fetch(options.endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
    },
    body: form,
    cache: "no-store",
  });

  if (!res.ok) return null;
  const data = (await res.json()) as { text?: string };
  return (data.text ?? "").trim() || null;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio");
    const speakerRaw = String(formData.get("speaker") ?? "fan");
    const speaker: "fan" | "dolly" = speakerRaw === "dolly" ? "dolly" : "fan";
    const sourceLang = normalizeLang(
      formData.get("sourceLang") ? String(formData.get("sourceLang")) : null,
      speaker === "dolly" ? "th" : "en"
    );
    const targetLang = normalizeLang(
      formData.get("targetLang") ? String(formData.get("targetLang")) : null,
      speaker === "dolly" ? "en" : "th"
    );
    const rawRoomId = String(formData.get("callRoomId") ?? "").trim();

    if (speaker === "dolly") {
      const adminPin = req.headers.get("x-dolly-admin-pin");
      if (!(await verifyAdminPin(adminPin))) {
        return NextResponse.json({ error: "Admin PIN required" }, { status: 401 });
      }
    }

    if (!(audioFile instanceof Blob) || audioFile.size < 400) {
      return NextResponse.json({ ok: true, skipped: true, reason: "empty_audio" });
    }

    if (audioFile.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Audio chunk too large" },
        { status: 413 }
      );
    }

    const geminiKey =
      process.env.GEMINI_API_KEY?.trim() ||
      process.env.GOOGLE_AI_API_KEY?.trim() ||
      "";
    const groqKey = process.env.GROQ_API_KEY?.trim() || "";
    const openaiKey = process.env.OPENAI_API_KEY?.trim() || "";

    if (!geminiKey && !groqKey && !openaiKey) {
      return NextResponse.json({
        ok: true,
        provider: "none",
        needsApiKey: true,
        subtitle: null,
      });
    }

    const arrayBuf = await audioFile.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuf);
    const rawMime = (audioFile.type || "audio/webm").split(";")[0].trim();
    const mimeType = rawMime.startsWith("audio/") ? rawMime : "audio/webm";

    let originalText = "";
    let translatedText = "";
    let provider = "none";

    // Priority 1: Gemini 2.5 Flash (single-step audio transcription + translation across all 13 languages)
    if (geminiKey) {
      const gem = await transcribeWithGemini({
        apiKey: geminiKey,
        audioBase64: audioBuffer.toString("base64"),
        mimeType,
        sourceLang,
        targetLang,
      });
      if (gem) {
        originalText = gem.originalText;
        translatedText = gem.translatedText;
        provider = "gemini";
      }
    }

    // Priority 2: Groq Whisper large-v3-turbo + translateText
    if (!originalText && groqKey) {
      const spoken = await transcribeWithWhisperEndpoint({
        endpoint: "https://api.groq.com/openai/v1/audio/transcriptions",
        apiKey: groqKey,
        model: "whisper-large-v3-turbo",
        audioBuffer,
        mimeType,
        sourceLang,
      });
      if (spoken) {
        originalText = spoken;
        provider = "groq-whisper";
      }
    }

    // Priority 3: OpenAI Whisper + translateText
    if (!originalText && openaiKey) {
      const spoken = await transcribeWithWhisperEndpoint({
        endpoint: "https://api.openai.com/v1/audio/transcriptions",
        apiKey: openaiKey,
        model: "whisper-1",
        audioBuffer,
        mimeType,
        sourceLang,
      });
      if (spoken) {
        originalText = spoken;
        provider = "openai-whisper";
      }
    }

    const cleanedOriginal = originalText.trim().slice(0, 400);
    if (!cleanedOriginal || NOISE_ONLY_REGEX.test(cleanedOriginal)) {
      return NextResponse.json({
        ok: true,
        provider,
        skipped: true,
        subtitle: null,
      });
    }

    // Translate if provider only transcribed (Whisper) and languages differ
    let finalTranslated = translatedText.trim();
    if (!finalTranslated) {
      if (sourceLang === targetLang) {
        finalTranslated = cleanedOriginal;
      } else {
        const tr = await translateText({
          text: cleanedOriginal,
          sourceLang,
          targetLang,
        });
        finalTranslated = tr.translatedText || cleanedOriginal;
      }
    }

    const callRoomId = SAFE_ROOM_ID.test(rawRoomId)
      ? rawRoomId
      : crypto.randomUUID();

    const sub: LiveCallSubtitle = {
      id: `sub_${crypto.randomBytes(5).toString("hex")}`,
      callRoomId,
      speaker,
      originalText: cleanedOriginal,
      translatedText: finalTranslated,
      sourceLang,
      targetLang,
      createdAt: new Date().toISOString(),
    };

    const subtitles = appendEphemeralSubtitle(callRoomId, sub);

    return NextResponse.json({
      ok: true,
      provider,
      callRoomId,
      subtitle: sub,
      subtitles,
    });
  } catch {
    return NextResponse.json(
      { error: "Audio transcription error" },
      { status: 500 }
    );
  }
}
