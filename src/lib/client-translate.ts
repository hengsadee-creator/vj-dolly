import type { SupportedLang } from "@/i18n/types";

const LANG_MAP: Record<SupportedLang, string> = {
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
 * Translates text seamlessly via /api/translate when running with a backend server,
 * with direct client fallback so auto-translation also works on static GitHub Pages!
 */
export async function translateClientText(options: {
  text: string;
  sourceLang: SupportedLang;
  targetLang: SupportedLang;
}): Promise<string> {
  const clean = options.text.trim();
  if (!clean || options.sourceLang === options.targetLang) return clean;

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

  if (!isStaticExport || apiBase) {
    try {
      const res = await fetch(`${apiBase}/api/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(options),
      });
      if (res.ok) {
        const data = (await res.json()) as { translatedText?: string };
        if (data.translatedText) return data.translatedText;
      }
    } catch {
      // Fall through to direct fallback
    }
  }

  // Client-side CORS-friendly translation fallback (MyMemory)
  try {
    const sl = LANG_MAP[options.sourceLang] ?? "en";
    const tl = LANG_MAP[options.targetLang] ?? "th";
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        clean.slice(0, 400)
      )}&langpair=${encodeURIComponent(sl)}|${encodeURIComponent(tl)}`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        responseData?: { translatedText?: string };
      };
      if (data.responseData?.translatedText) {
        return data.responseData.translatedText;
      }
    }
  } catch {
    // Return original if offline
  }

  return clean;
}

/**
 * Compresses an uploaded image File into a crisp square 256x256 JPEG data URL
 * so per-user avatars save cleanly in localStorage and sync fast to Dolly Admin.
 */
export async function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
