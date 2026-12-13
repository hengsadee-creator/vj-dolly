import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getAppDownloadsCount,
  getPrivateThread,
  listAllThreadsForDollyAdmin,
  savePrivateThread,
  verifyAdminPin,
  type PrivateChatMessage,
} from "@/lib/chat-store";
import { notifyTelegramFan } from "@/lib/telegram";
import { translateText } from "@/lib/translate";
import { sendFanPersonalPush } from "@/lib/web-push";

export const dynamic = "force-dynamic";

/**
 * VJ DOLLY ADMIN ONLY: Lists all private fan threads, incoming video calls, and app download stats.
 */
export async function GET(req: NextRequest) {
  const pin = req.headers.get("x-dolly-admin-pin");
  if (!(await verifyAdminPin(pin))) {
    return NextResponse.json({ error: "Invalid Admin PIN" }, { status: 401 });
  }

  const [threads, downloads] = await Promise.all([
    listAllThreadsForDollyAdmin(),
    getAppDownloadsCount(),
  ]);

  return NextResponse.json({
    ok: true,
    downloads,
    totalFans: threads.length,
    ringingCalls: threads.filter((t) => t.callSession?.status === "ringing")
      .length,
    threads,
  });
}

/**
 * VJ DOLLY ADMIN ONLY: Sends a Thai reply to a specific fan, automatically translating
 * into that fan's selected language (out of 12 languages).
 */
export async function POST(req: NextRequest) {
  const pin = req.headers.get("x-dolly-admin-pin");
  if (!(await verifyAdminPin(pin))) {
    return NextResponse.json({ error: "Invalid Admin PIN" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      fanId?: string;
      text?: string;
      markReadOnly?: boolean;
    };

    const fanId = (body.fanId ?? "").trim();
    const thread = await getPrivateThread(fanId);
    if (!thread) {
      return NextResponse.json({ error: "Fan thread not found" }, { status: 404 });
    }

    if (body.markReadOnly) {
      thread.unreadForDolly = 0;
      await savePrivateThread(thread);
      return NextResponse.json({ ok: true, thread });
    }

    const originalThai = (body.text ?? "").trim().slice(0, 1200);
    if (!originalThai) {
      return NextResponse.json({ error: "Reply text required" }, { status: 400 });
    }

    // Auto-translate Dolly's Thai message into this fan's preferred language
    const tr = await translateText({
      text: originalThai,
      sourceLang: "th",
      targetLang: thread.fan.lang,
    });

    const now = new Date().toISOString();
    const reply: PrivateChatMessage = {
      id: `dolly_${crypto.randomBytes(6).toString("hex")}`,
      sender: "dolly",
      originalText: originalThai,
      originalLang: "th",
      translatedText: tr.translatedText || originalThai,
      targetLang: thread.fan.lang,
      createdAt: now,
    };

    thread.messages.push(reply);
    thread.unreadForDolly = 0;
    thread.lastActivityAt = now;
    await savePrivateThread(thread);

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
      "https://vj-dolly.vercel.app";
    const replyPreview = (reply.translatedText || reply.originalText).slice(0, 140);
    await Promise.allSettled([
      sendFanPersonalPush({
        fanId: thread.fan.fanId,
        title: "💕 VJ Dolly ตอบกลับแชทคุณแล้ว!",
        body: replyPreview,
        url: `${siteUrl}/chat`,
        tag: "vj-dolly-chat-reply",
      }),
      notifyTelegramFan({
        fanId: thread.fan.fanId,
        title: "💕 VJ Dolly ตอบกลับแชทคุณแล้ว!",
        body: replyPreview,
        url: `${siteUrl}/chat`,
        buttonLabel: "💬 เปิดอ่านและตอบกลับ",
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: reply,
      thread,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to send Dolly reply" },
      { status: 500 }
    );
  }
}
