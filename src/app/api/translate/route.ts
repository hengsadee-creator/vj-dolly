import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import { translateText } from "@/lib/translate";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      sourceLang?: string;
      targetLang?: SupportedLang;
    };

    const text = (body.text ?? "").trim();
    if (!text) {
      return NextResponse.json({ translatedText: "" });
    }

    const result = await translateText({
      text: text.slice(0, 1000),
      sourceLang: body.sourceLang ?? "auto",
      targetLang: body.targetLang ?? "th",
    });

    return NextResponse.json(result, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  } catch {
    return NextResponse.json(
      { error: "Translation failed" },
      { status: 500 }
    );
  }
}
