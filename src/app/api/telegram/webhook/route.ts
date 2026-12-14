import { NextRequest, NextResponse } from "next/server";
import { PROFILE_CONFIG } from "@/config/profile";
import { verifyAdminPin } from "@/lib/chat-store";
import {
  registerTelegramAdminChat,
  removeTelegramSubscriber,
  sendTelegramMessage,
  upsertTelegramSubscriber,
} from "@/lib/telegram";
import { getLiveStatus } from "@/lib/tiktok-live";

export const dynamic = "force-dynamic";

interface TelegramUpdate {
  message?: {
    message_id?: number;
    text?: string;
    chat?: {
      id?: number | string;
      username?: string;
      first_name?: string;
      type?: string;
    };
  };
}

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (expectedSecret) {
    const incomingSecret = req.headers.get("x-telegram-bot-api-secret-token");
    if (incomingSecret !== expectedSecret) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  try {
    const update = (await req.json()) as TelegramUpdate;
    const msg = update.message;
    const chatId = msg?.chat?.id !== undefined ? String(msg.chat.id) : "";
    const text = (msg?.text ?? "").trim();

    if (!chatId) {
      return NextResponse.json({ ok: true });
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
      "https://vj-dolly.vercel.app";
    const dollyLiveUrl = `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`;
    const roomLiveUrl = `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`;
    const firstName = msg?.chat?.first_name || "ที่รัก";
    const username = msg?.chat?.username;

    // 1. /start or /start fan_<fanId>
    if (text.startsWith("/start")) {
      const parts = text.split(/\s+/);
      const startParam = parts[1]?.trim() ?? "";
      const linkedFanId = startParam.startsWith("fan_")
        ? startParam.slice(4).replace(/[^a-zA-Z0-9:_-]/g, "").slice(0, 64)
        : undefined;

      await upsertTelegramSubscriber({
        chatId,
        username,
        firstName,
        fanId: linkedFanId,
      });

      await sendTelegramMessage({
        chatId,
        htmlText:
          `<b>💕 Welcome to Family VJ Dolly, ${firstName}!</b>\n\n` +
          `✅ <b>LIVE Alerts Activated!</b>\n` +
          `• Instant alerts when <b>VJ Dolly (@naomimouymumu)</b> or <b>@TOP-1919</b> goes LIVE on TikTok\n` +
          `• Official announcements directly from Dolly\n` +
          (linkedFanId
            ? `• 🔗 Linked to your Video Call profile — you'll get notified if Dolly calls you back!\n`
            : "") +
          `\n⏰ <b>Daily LIVE:</b> 04:00 - 08:00 AM (Thailand ICT / UTC+7)`,
        buttons: [
          [{ text: "🔴 Watch VJ Dolly LIVE", url: dollyLiveUrl }],
          [{ text: "✨ Room @TOP-1919 / top 191", url: roomLiveUrl }],
          [
            { text: "📹 1-on-1 Video Call with Dolly", url: `${siteUrl}/call` },
            { text: "🌐 Official Portal", url: siteUrl },
          ],
        ],
      });

      return NextResponse.json({ ok: true });
    }

    // 2. /admin <PIN> — Binds VJ Dolly's personal Telegram to receive incoming video call alerts!
    if (text.startsWith("/admin")) {
      const pinAttempt = text.replace(/^\/admin\s*/i, "").trim();
      if (pinAttempt && (await verifyAdminPin(pinAttempt))) {
        await upsertTelegramSubscriber({ chatId, username, firstName });
        await registerTelegramAdminChat(chatId);
        await sendTelegramMessage({
          chatId,
          htmlText:
            `<b>👑 เชื่อมต่อ Telegram แอดมิน VJ Dolly สำเร็จแล้ว!</b>\n\n` +
            `ต่อไปนี้เมื่อมีแฟนคลับกดโทรวิดีโอคอลหาดอลลี่ บอทจะแจ้งเตือนเด้งเข้า Telegram นี้ทันที ให้กดเปิดหน้า Admin รับสายพร้อมแปลภาษา 2 ทางได้เลยค่ะ 💕`,
          buttons: [[{ text: "📲 เปิดหน้า Admin รับสาย", url: `${siteUrl}/admin` }]],
        });
      } else {
        await sendTelegramMessage({
          chatId,
          htmlText:
            `🔒 รหัส PIN แอดมินไม่ถูกต้อง กรุณาพิมพ์ <code>/admin รหัสPIN</code> ค่ะ`,
        });
      }
      return NextResponse.json({ ok: true });
    }

    // 3. /live — Instant real-time TikTok LIVE check
    if (text.startsWith("/live")) {
      await upsertTelegramSubscriber({ chatId, username, firstName });
      const live = await getLiveStatus();
      const statusText = live.dolly.isLive
        ? `🔴 <b>VJ Dolly is LIVE NOW!</b> Tap below to join the stream 💕`
        : live.room.isLive
          ? `✨ <b>Room @TOP-1919 is LIVE NOW!</b> Tap below to watch.`
          : `🌙 Dolly is resting right now.\n⏰ Daily LIVE: <b>04:00 - 08:00 AM (Thailand ICT)</b>`;

      await sendTelegramMessage({
        chatId,
        htmlText: statusText,
        buttons: [
          [{ text: "🔴 Open VJ Dolly LIVE", url: dollyLiveUrl }],
          [{ text: "✨ Open Room TOP-1919", url: roomLiveUrl }],
        ],
      });
      return NextResponse.json({ ok: true });
    }

    // 4. /call (or legacy /chat) — Direct 1-on-1 Live Video Call shortcut
    if (text.startsWith("/call") || text.startsWith("/chat")) {
      await sendTelegramMessage({
        chatId,
        htmlText:
          `<b>📹 1-on-1 Live Video Call with VJ Dolly</b>\n\n` +
          `Connect directly in portrait 9:16 video with automatic two-way live subtitle translation across 13 languages 💕`,
        buttons: [[{ text: "📹 Start Video Call with Dolly", url: `${siteUrl}/call` }]],
      });
      return NextResponse.json({ ok: true });
    }

    // 5. /stop — Unsubscribe cleanly
    if (text.startsWith("/stop")) {
      await removeTelegramSubscriber(chatId);
      await sendTelegramMessage({
        chatId,
        htmlText:
          `🔕 Alerts paused. Send /start anytime to turn VJ Dolly LIVE alerts back on 💕`,
      });
      return NextResponse.json({ ok: true });
    }

    // Default helpful response for any other text
    await upsertTelegramSubscriber({ chatId, username, firstName });
    await sendTelegramMessage({
      chatId,
      htmlText:
        `💕 Thanks for messaging! Tap below to start a <b>1-on-1 Live Video Call</b> with VJ Dolly (automatic 2-way live translation) or join her TikTok LIVE 👇`,
      buttons: [
        [{ text: "📹 1-on-1 Video Call with Dolly", url: `${siteUrl}/call` }],
        [{ text: "🔴 Watch VJ Dolly LIVE", url: dollyLiveUrl }],
      ],
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[telegram/webhook] error:", err);
    return NextResponse.json({ ok: true });
  }
}
