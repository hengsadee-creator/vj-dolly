import { NextRequest, NextResponse } from "next/server";
import { verifyAdminPin } from "@/lib/chat-store";
import {
  getTelegramStats,
  setupTelegramWebhookAndProfile,
  telegramApiCall,
} from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function GET() {
  const [stats, me, webhookInfo] = await Promise.all([
    getTelegramStats(),
    telegramApiCall<{ username?: string; first_name?: string }>("getMe"),
    telegramApiCall<{ url?: string; pending_update_count?: number }>(
      "getWebhookInfo"
    ),
  ]);

  return NextResponse.json({
    ok: true,
    ...stats,
    botInfo: me.ok ? me.result : null,
    webhookUrl: webhookInfo.ok ? webhookInfo.result?.url || "" : "",
    pendingUpdates: webhookInfo.ok
      ? webhookInfo.result?.pending_update_count ?? 0
      : 0,
  });
}

export async function POST(req: NextRequest) {
  const pin = req.headers.get("x-dolly-admin-pin");
  const authHeader = req.headers.get("authorization");
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  const isAuthorizedBySecret =
    Boolean(webhookSecret) && authHeader === `Bearer ${webhookSecret}`;

  if (!isAuthorizedBySecret && !(await verifyAdminPin(pin))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
    req.nextUrl.origin;

  const result = await setupTelegramWebhookAndProfile(origin);
  return NextResponse.json({ ok: result.webhook.ok, ...result });
}
