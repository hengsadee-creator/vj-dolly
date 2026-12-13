import { PROFILE_CONFIG } from "@/config/profile";
import { readCloudDoc, writeCloudDoc } from "./cloud-db";

export interface TelegramSubscriber {
  chatId: string;
  username?: string;
  firstName?: string;
  fanId?: string;
  subscribedAt: string;
  updatedAt: string;
}

interface TelegramDbDoc {
  subscribers: Record<string, TelegramSubscriber>;
  adminChatIds: string[];
}

const TELEGRAM_DOC_KEY = "telegram-subscribers";

export const TELEGRAM_BOT_USERNAME =
  process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.trim() || "Family_Dolly_bot";

export function getTelegramBotUrl(fanId?: string): string {
  if (fanId && /^[a-zA-Z0-9_-]{4,64}$/.test(fanId)) {
    return `https://t.me/${TELEGRAM_BOT_USERNAME}?start=fan_${encodeURIComponent(fanId)}`;
  }
  return `https://t.me/${TELEGRAM_BOT_USERNAME}`;
}

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());
}

function getBotToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export async function telegramApiCall<T = unknown>(
  method: string,
  payload: Record<string, unknown> = {}
): Promise<{ ok: boolean; result?: T; description?: string; errorCode?: number }> {
  const token = getBotToken();
  if (!token) {
    return { ok: false, description: "TELEGRAM_BOT_TOKEN not configured" };
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const data = (await res.json()) as {
      ok?: boolean;
      result?: T;
      description?: string;
      error_code?: number;
    };
    return {
      ok: Boolean(data.ok),
      result: data.result,
      description: data.description,
      errorCode: data.error_code,
    };
  } catch (err) {
    return {
      ok: false,
      description: err instanceof Error ? err.message : "Telegram API error",
    };
  }
}

export interface TelegramInlineButton {
  text: string;
  url: string;
}

export async function sendTelegramMessage(options: {
  chatId: string;
  htmlText: string;
  buttons?: TelegramInlineButton[][];
}): Promise<{ ok: boolean; blocked?: boolean; description?: string }> {
  const res = await telegramApiCall("sendMessage", {
    chat_id: options.chatId,
    text: options.htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: false,
    ...(options.buttons && options.buttons.length > 0
      ? { reply_markup: { inline_keyboard: options.buttons } }
      : {}),
  });

  if (!res.ok) {
    const blocked = res.errorCode === 403 || res.errorCode === 400;
    return { ok: false, blocked, description: res.description };
  }
  return { ok: true };
}

async function readTelegramDb(): Promise<TelegramDbDoc> {
  return readCloudDoc<TelegramDbDoc>(TELEGRAM_DOC_KEY, {
    subscribers: {},
    adminChatIds: [],
  });
}

export async function upsertTelegramSubscriber(input: {
  chatId: string;
  username?: string;
  firstName?: string;
  fanId?: string;
}): Promise<TelegramSubscriber> {
  const db = await readTelegramDb();
  const now = new Date().toISOString();
  const existing = db.subscribers[input.chatId];

  const record: TelegramSubscriber = {
    chatId: input.chatId,
    username: input.username ?? existing?.username,
    firstName: input.firstName ?? existing?.firstName,
    fanId: input.fanId ?? existing?.fanId,
    subscribedAt: existing?.subscribedAt ?? now,
    updatedAt: now,
  };

  db.subscribers[input.chatId] = record;
  await writeCloudDoc(TELEGRAM_DOC_KEY, db);
  return record;
}

export async function removeTelegramSubscriber(chatId: string): Promise<void> {
  const db = await readTelegramDb();
  if (db.subscribers[chatId]) {
    delete db.subscribers[chatId];
    await writeCloudDoc(TELEGRAM_DOC_KEY, db);
  }
}

export async function registerTelegramAdminChat(chatId: string): Promise<void> {
  const db = await readTelegramDb();
  if (!db.adminChatIds.includes(chatId)) {
    db.adminChatIds.push(chatId);
    await writeCloudDoc(TELEGRAM_DOC_KEY, db);
  }
}

export async function getTelegramStats(): Promise<{
  configured: boolean;
  botUsername: string;
  subscribers: number;
  adminBindings: number;
}> {
  const db = await readTelegramDb();
  return {
    configured: isTelegramConfigured(),
    botUsername: TELEGRAM_BOT_USERNAME,
    subscribers: Object.keys(db.subscribers).length,
    adminBindings: db.adminChatIds.length,
  };
}

export async function broadcastTelegramAnnouncement(options: {
  title: string;
  body: string;
  url: string;
  buttonLabel?: string;
}): Promise<{
  sent: number;
  failed: number;
  removedBlocked: number;
  total: number;
  configured: boolean;
}> {
  if (!isTelegramConfigured()) {
    return { sent: 0, failed: 0, removedBlocked: 0, total: 0, configured: false };
  }

  const db = await readTelegramDb();
  const list = Object.values(db.subscribers);
  if (list.length === 0) {
    return { sent: 0, failed: 0, removedBlocked: 0, total: 0, configured: true };
  }

  const htmlText = `<b>${escapeHtml(options.title.trim() || "💕 ประกาศจาก VJ Dolly")}</b>\n\n${escapeHtml(options.body.trim())}`;
  const targetUrl = options.url.trim() || "https://vj-dolly.vercel.app";
  const buttons: TelegramInlineButton[][] = [
    [{ text: options.buttonLabel || "✨ เปิดดูเลย", url: targetUrl }],
  ];

  let sent = 0;
  let failed = 0;
  const blockedIds: string[] = [];

  await Promise.all(
    list.map(async (sub) => {
      const res = await sendTelegramMessage({
        chatId: sub.chatId,
        htmlText,
        buttons,
      });
      if (res.ok) {
        sent += 1;
      } else {
        failed += 1;
        if (res.blocked) blockedIds.push(sub.chatId);
      }
    })
  );

  if (blockedIds.length > 0) {
    for (const cid of blockedIds) {
      delete db.subscribers[cid];
    }
    await writeCloudDoc(TELEGRAM_DOC_KEY, db);
  }

  return {
    sent,
    failed,
    removedBlocked: blockedIds.length,
    total: list.length,
    configured: true,
  };
}

export async function broadcastTelegramLive(channel: "dolly" | "room") {
  const isDolly = channel === "dolly";
  const url = isDolly
    ? `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`
    : `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`;

  return broadcastTelegramAnnouncement({
    title: isDolly
      ? "🔴 VJ Dolly กำลังไลฟ์สดแล้วตอนนี้! 💕"
      : "✨ ห้อง @TOP-1919 / top 191 กำลังไลฟ์สดแล้ว!",
    body: isDolly
      ? "ดอลลี่ (@naomimouymumu) ขึ้นไลฟ์เต้นบน TikTok แล้วนะ! กดปุ่มด้านล่างเด้งเข้าห้องไลฟ์ได้เลย 💃✨\n\nDolly is LIVE on TikTok right now — tap below to join!"
      : "ห้อง @TOP-1919 (@top1919s) กำลังไลฟ์สดอยู่ตอนนี้ กดปุ่มด้านล่างเพื่อเข้าชมได้เลย!",
    url,
    buttonLabel: isDolly ? "🔴 เข้าห้องไลฟ์ VJ Dolly ทันที" : "✨ เข้าห้องไลฟ์ TOP-1919",
  });
}

export async function notifyTelegramFan(options: {
  fanId: string;
  title: string;
  body: string;
  url: string;
  buttonLabel?: string;
}): Promise<{ sent: number }> {
  if (!isTelegramConfigured() || !options.fanId) return { sent: 0 };
  const db = await readTelegramDb();
  const matches = Object.values(db.subscribers).filter(
    (s) => s.fanId === options.fanId
  );
  if (matches.length === 0) return { sent: 0 };

  let sent = 0;
  const htmlText = `<b>${escapeHtml(options.title)}</b>\n\n${escapeHtml(options.body)}`;
  await Promise.all(
    matches.map(async (sub) => {
      const res = await sendTelegramMessage({
        chatId: sub.chatId,
        htmlText,
        buttons: [[{ text: options.buttonLabel || "💬 เปิดแชทเลย", url: options.url }]],
      });
      if (res.ok) sent += 1;
    })
  );
  return { sent };
}

export async function notifyTelegramAdmins(options: {
  title: string;
  body: string;
  url: string;
  buttonLabel?: string;
}): Promise<{ sent: number }> {
  if (!isTelegramConfigured()) return { sent: 0 };
  const db = await readTelegramDb();
  if (db.adminChatIds.length === 0) return { sent: 0 };

  let sent = 0;
  const htmlText = `<b>${escapeHtml(options.title)}</b>\n\n${escapeHtml(options.body)}`;
  await Promise.all(
    db.adminChatIds.map(async (chatId) => {
      const res = await sendTelegramMessage({
        chatId,
        htmlText,
        buttons: [[{ text: options.buttonLabel || "📲 เปิดหน้า Admin ดอลลี่", url: options.url }]],
      });
      if (res.ok) sent += 1;
    })
  );
  return { sent };
}

export async function setupTelegramWebhookAndProfile(siteOrigin: string) {
  const cleanOrigin = siteOrigin.replace(/\/$/, "");
  const webhookUrl = `${cleanOrigin}/api/telegram/webhook`;
  const secretToken = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

  const [webhookRes, commandsRes, shortDescRes, descRes] = await Promise.all([
    telegramApiCall("setWebhook", {
      url: webhookUrl,
      ...(secretToken ? { secret_token: secretToken } : {}),
      allowed_updates: ["message"],
      drop_pending_updates: false,
    }),
    telegramApiCall("setMyCommands", {
      commands: [
        { command: "start", description: "🔔 เปิดรับแจ้งเตือน VJ Dolly LIVE & ประกาศ" },
        { command: "live", description: "🔴 เช็คสถานะไลฟ์สด VJ Dolly / TOP-1919" },
        { command: "chat", description: "💬 แชทส่วนตัว & วิดีโอคอลกับดอลลี่" },
        { command: "stop", description: "🔕 ปิดรับแจ้งเตือน" },
      ],
    }),
    telegramApiCall("setMyShortDescription", {
      short_description:
        "Official VJ Dolly (@naomimouymumu) & @TOP-1919 LIVE Alerts & Fan Club Bot 💕🇹🇭",
    }),
    telegramApiCall("setMyDescription", {
      description:
        "💕 บอทแจ้งเตือนอย่างเป็นทางการของ VJ Dolly (@naomimouymumu) Dance VJ Thailand 🇹🇭\n\nกด Start เพื่อรับแจ้งเตือนทันทีเมื่อดอลลี่หรือห้อง @TOP-1919 ขึ้นไลฟ์สด (04:00 - 08:00 น.) รวมถึงประกาศพิเศษ แชทส่วนตัว และวิดีโอคอล!",
    }),
  ]);

  return {
    webhookUrl,
    webhook: webhookRes,
    commands: commandsRes,
    shortDescription: shortDescRes,
    description: descRes,
  };
}
