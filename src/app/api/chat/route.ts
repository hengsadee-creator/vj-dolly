import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import {
  getPrivateThread,
  savePrivateThread,
  type PrivateChatMessage,
  type PrivateFanThread,
} from "@/lib/chat-store";
import { notifyTelegramAdmins } from "@/lib/telegram";
import { translateText } from "@/lib/translate";

export const dynamic = "force-dynamic";

const SAFE_FAN_ID = /^[a-zA-Z0-9:_-]{4,80}$/;

/**
 * STRICT PRIVACY: Returns ONLY the requesting fan's private 1-on-1 thread with VJ Dolly.
 * Fans can never view or message any other fan.
 */
export async function GET(req: NextRequest) {
  const fanId = req.nextUrl.searchParams.get("fanId")?.trim() ?? "";
  if (!SAFE_FAN_ID.test(fanId)) {
    return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
  }

  const thread = await getPrivateThread(fanId);
  return NextResponse.json({
    thread,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      fanId?: string;
      fanName?: string;
      fanAvatar?: string;
      fanLang?: SupportedLang;
      provider?: string;
      text?: string;
      imageDataUrl?: string;
    };

    const fanId = (body.fanId ?? "").trim();
    if (!SAFE_FAN_ID.test(fanId)) {
      return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
    }

    const originalText = (body.text ?? "").trim().slice(0, 1200);
    const imageDataUrl =
      body.imageDataUrl && body.imageDataUrl.startsWith("data:image/")
        ? body.imageDataUrl.slice(0, 350_000)
        : undefined;

    if (!originalText && !imageDataUrl) {
      return NextResponse.json(
        { error: "Message text or image is required" },
        { status: 400 }
      );
    }

    const fanLang: SupportedLang = body.fanLang ?? "en";
    const now = new Date().toISOString();

    // Auto-translate fan's message into Thai ("th") for VJ Dolly
    const translation = originalText
      ? await translateText({
          text: originalText,
          sourceLang: fanLang,
          targetLang: "th",
        })
      : { translatedText: "" };

    const existing = await getPrivateThread(fanId);

    const newMessage: PrivateChatMessage = {
      id: `msg_${crypto.randomBytes(6).toString("hex")}`,
      sender: "fan",
      originalText,
      originalLang: fanLang,
      translatedText: translation.translatedText || originalText,
      targetLang: "th",
      imageDataUrl,
      createdAt: now,
    };

    const updatedThread: PrivateFanThread = {
      fan: {
        fanId,
        name: (body.fanName ?? existing?.fan.name ?? "Dolly's Fan").slice(0, 60),
        avatar: body.fanAvatar ?? existing?.fan.avatar,
        lang: fanLang,
        provider: body.provider ?? existing?.fan.provider ?? "guest",
        updatedAt: now,
      },
      messages: [...(existing?.messages ?? []), newMessage],
      callSession: existing?.callSession,
      unreadForDolly: (existing?.unreadForDolly ?? 0) + 1,
      lastActivityAt: now,
    };

    await savePrivateThread(updatedThread);

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
      "https://vj-dolly.vercel.app";
    await notifyTelegramAdmins({
      title: `💬 ข้อความใหม่จาก ${updatedThread.fan.name}`,
      body:
        newMessage.translatedText ||
        newMessage.originalText ||
        "ส่งรูปภาพมาให้ดอลลี่ 📸",
      url: `${siteUrl}/admin`,
      buttonLabel: "📲 เปิดตอบแชทใน Admin",
    }).catch(() => {});

    return NextResponse.json({
      ok: true,
      message: newMessage,
      thread: updatedThread,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
