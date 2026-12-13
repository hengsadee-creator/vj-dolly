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
          `<b>💕 ยินดีต้อนรับสู่ Family VJ Dolly นะคะ ${firstName}!</b>\n\n` +
          `✅ <b>เปิดรับแจ้งเตือนเรียบร้อยแล้ว!</b>\n` +
          `• แจ้งเตือนทันทีเมื่อ <b>VJ Dolly (@naomimouymumu)</b> หรือห้อง <b>@TOP-1919</b> ขึ้นไลฟ์สด\n` +
          `• รับประกาศพิเศษจากดอลลี่โดยตรง\n` +
          (linkedFanId
            ? `• 🔗 เชื่อมต่อบัญชีแชทของคุณแล้ว (ดอลลี่ตอบแชทหรือวิดีโอคอลจะแจ้งเตือนเข้า Telegram นี้ทันที!)\n`
            : "") +
          `\n⏰ <b>เวลาไลฟ์ประจำ:</b> ทุกวัน 04:00 - 08:00 น. (เวลาไทย)`,
        buttons: [
          [{ text: "🔴 เข้าห้องไลฟ์ VJ Dolly", url: dollyLiveUrl }],
          [{ text: "✨ ห้อง @TOP-1919 / top 191", url: roomLiveUrl }],
          [
            { text: "💬 แชท & วิดีโอคอลกับดอลลี่", url: `${siteUrl}/chat` },
            { text: "🌐 เปิดเว็บ VJ Dolly", url: siteUrl },
          ],
        ],
      });

      return NextResponse.json({ ok: true });
    }

    // 2. /admin <PIN> — Binds VJ Dolly's personal Telegram to receive incoming fan chats & video call alerts!
    if (text.startsWith("/admin")) {
      const pinAttempt = text.replace(/^\/admin\s*/i, "").trim();
      if (pinAttempt && (await verifyAdminPin(pinAttempt))) {
        await upsertTelegramSubscriber({ chatId, username, firstName });
        await registerTelegramAdminChat(chatId);
        await sendTelegramMessage({
          chatId,
          htmlText:
            `<b>👑 เชื่อมต่อ Telegram แอดมิน VJ Dolly สำเร็จแล้ว!</b>\n\n` +
            `ต่อไปนี้เมื่อมีแฟนคลับส่งข้อความมาในหน้าแชท หรือกดโทรวิดีโอคอลหาดอลลี่ บอทจะแจ้งเตือนเด้งเข้า Telegram นี้ทันทีพร้อมแปลภาษาไทยให้เลยค่ะ 💕`,
          buttons: [[{ text: "📲 เปิดหน้า Admin ดอลลี่", url: `${siteUrl}/admin` }]],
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
        ? `🔴 <b>VJ Dolly กำลังไลฟ์สดอยู่ตอนนี้เลย!</b> รีบกดเข้าไปดูกันนะ 💕`
        : live.room.isLive
          ? `✨ <b>ห้อง @TOP-1919 กำลังไลฟ์สดอยู่ตอนนี้!</b> กดเข้าห้องด้านล่างได้เลย`
          : `🌙 ตอนนี้ดอลลี่กำลังพักผ่อนค่ะ\n⏰ เจอกันไลฟ์ประจำทุกวัน <b>04:00 - 08:00 น. (เวลาไทย)</b>`;

      await sendTelegramMessage({
        chatId,
        htmlText: statusText,
        buttons: [
          [{ text: "🔴 เปิดห้องไลฟ์ VJ Dolly", url: dollyLiveUrl }],
          [{ text: "✨ เปิดห้อง TOP-1919", url: roomLiveUrl }],
        ],
      });
      return NextResponse.json({ ok: true });
    }

    // 4. /chat — Direct private chat & video call shortcut
    if (text.startsWith("/chat")) {
      await sendTelegramMessage({
        chatId,
        htmlText:
          `<b>💬 แชทส่วนตัว & วิดีโอคอลกับ VJ Dolly</b>\n\n` +
          `แชทส่วนตัว 1-ต่อ-1 พร้อมระบบแปลภาษา 12 ภาษาอัตโนมัติ และกล้อง Beauty 9:16 กดเข้าห้องแชทด้านล่างได้เลยค่ะ 💕`,
        buttons: [[{ text: "💬 เปิดแชทส่วนตัวกับดอลลี่", url: `${siteUrl}/chat` }]],
      });
      return NextResponse.json({ ok: true });
    }

    // 5. /stop — Unsubscribe cleanly
    if (text.startsWith("/stop")) {
      await removeTelegramSubscriber(chatId);
      await sendTelegramMessage({
        chatId,
        htmlText:
          `🔕 ปิดรับแจ้งเตือนจาก Family VJ Dolly เรียบร้อยแล้วค่ะ หากอยากกลับมาเปิดใหม่พิมพ์ /start ได้ตลอดเวลานะคะ 💕`,
      });
      return NextResponse.json({ ok: true });
    }

    // Default helpful response for any other text
    await upsertTelegramSubscriber({ chatId, username, firstName });
    await sendTelegramMessage({
      chatId,
      htmlText:
        `💕 ขอบคุณที่ทักมานะคะ! หากต้องการคุยส่วนตัวหรือวิดีโอคอลกับ <b>VJ Dolly</b> กดเข้าหน้าแชทด้านล่างได้เลย (ระบบแปลภาษาอัตโนมัติ) 👇`,
      buttons: [
        [{ text: "💬 แชท & วิดีโอคอลกับดอลลี่", url: `${siteUrl}/chat` }],
        [{ text: "🔴 ดูไลฟ์ TikTok VJ Dolly", url: dollyLiveUrl }],
      ],
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[telegram/webhook] error:", err);
    return NextResponse.json({ ok: true });
  }
}
