import type { SupportedLang } from "@/i18n/types";

const GOOGLE_LANG_MAP: Record<SupportedLang, string> = {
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

export async function translateText(options: {
  text: string;
  sourceLang?: string;
  targetLang: SupportedLang;
}): Promise<{ translatedText: string; detectedSource?: string }> {
  const clean = options.text.trim();
  if (!clean) return { translatedText: "" };

  const tl = GOOGLE_LANG_MAP[options.targetLang] ?? "en";
  const sl =
    options.sourceLang && options.sourceLang !== "auto"
      ? GOOGLE_LANG_MAP[options.sourceLang as SupportedLang] ?? options.sourceLang
      : "auto";

  if (sl === tl) {
    return { translatedText: clean, detectedSource: sl };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  try {
    // Primary fast translation endpoint
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(clean)}`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
      cache: "no-store",
    });

    if (res.ok) {
      const data = (await res.json()) as [
        Array<[string, string]>,
        unknown,
        string?,
      ];
      const segments = Array.isArray(data?.[0]) ? data[0] : [];
      const joined = segments
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
        .join("")
        .trim();

      if (joined) {
        return {
          translatedText: joined,
          detectedSource: typeof data?.[2] === "string" ? data[2] : sl,
        };
      }
    }

    // Secondary fallback: MyMemory free translation API
    const mmSource = sl === "auto" ? "en" : sl;
    const mmRes = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        clean.slice(0, 450)
      )}&langpair=${encodeURIComponent(mmSource)}|${encodeURIComponent(tl)}`,
      { signal: controller.signal, cache: "no-store" }
    );
    if (mmRes.ok) {
      const mmData = (await mmRes.json()) as {
        responseData?: { translatedText?: string };
      };
      const text = mmData.responseData?.translatedText?.trim();
      if (text) {
        return { translatedText: text, detectedSource: mmSource };
      }
    }

    return { translatedText: clean, detectedSource: sl };
  } catch {
    return { translatedText: clean, detectedSource: sl };
  } finally {
    clearTimeout(timeout);
  }
}
