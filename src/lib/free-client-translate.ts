import type { SupportedLang } from "@/i18n/types";

const GOOGLE_CODE_MAP: Record<SupportedLang, string> = {
  en: "en",
  th: "th",
  "zh-CN": "zh-CN",
  "zh-TW": "zh-TW",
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

/**
 * 100% Free, Zero-API-Key Client-Side Neural Machine Translation.
 * Calls Google's free dict-chrome-ex endpoint directly from the browser (~100ms, zero server rate limits),
 * falling back cleanly to Google's free `gtx` endpoint if needed.
 */
export async function translateFreeClientSide(options: {
  text: string;
  sourceLang: SupportedLang;
  targetLang: SupportedLang;
}): Promise<string> {
  const clean = options.text.trim();
  if (!clean) return "";

  const sl = GOOGLE_CODE_MAP[options.sourceLang] ?? "en";
  const tl = GOOGLE_CODE_MAP[options.targetLang] ?? "th";

  // Same-language (e.g. Thai <-> Thai) bypass
  if (sl === tl) return clean;

  // 1. Primary: clients5.google.com/translate_a/t?client=dict-chrome-ex (100% free, zero API keys)
  try {
    const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as unknown;
      if (Array.isArray(data)) {
        const first = data[0];
        if (typeof first === "string" && first.trim()) {
          return first.trim();
        }
        if (Array.isArray(first) && typeof first[0] === "string" && first[0].trim()) {
          return first[0].trim();
        }
      }
    }
  } catch {
    // Fallback to gtx endpoint below
  }

  // 2. Secondary free client-side fallback: translate.googleapis.com gtx
  try {
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(gtxUrl, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as [Array<[string, string]>];
      const segments = Array.isArray(data?.[0]) ? data[0] : [];
      const joined = segments
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
        .join("")
        .trim();
      if (joined) return joined;
    }
  } catch {
    // Caller can fall back to zero-key server proxy in /api/call
  }

  return "";
}
