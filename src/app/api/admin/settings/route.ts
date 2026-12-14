import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSettings,
  updateAdminSettings,
  verifyAdminPin,
  type CallAvailabilityMode,
} from "@/lib/chat-store";
import { listFanSubscriptions } from "@/lib/push-store";
import { countRegisteredAccounts } from "@/lib/user-accounts";
import {
  broadcastTelegramAnnouncement,
  broadcastTelegramLive,
  getTelegramStats,
} from "@/lib/telegram";
import { invalidateLiveStatusCache } from "@/lib/tiktok-live";
import {
  broadcastCustomNotification,
  broadcastLiveNotification,
} from "@/lib/web-push";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const pin = req.headers.get("x-dolly-admin-pin");
  if (!(await verifyAdminPin(pin))) {
    return NextResponse.json({ error: "Invalid Admin PIN" }, { status: 401 });
  }

  const [settings, pushSubs, registeredUsers, tgStats] = await Promise.all([
    getAdminSettings(),
    listFanSubscriptions(),
    countRegisteredAccounts(),
    getTelegramStats(),
  ]);

  return NextResponse.json({
    ok: true,
    liveOverride: settings.liveOverride,
    manualDollyLive: Boolean(settings.manualDollyLive),
    manualRoomLive: Boolean(settings.manualRoomLive),
    callAvailability: settings.callAvailability ?? "online",
    muteAdminTelegramAlerts: Boolean(settings.muteAdminTelegramAlerts),
    announcement: settings.announcement ?? "",
    updatedAt: settings.updatedAt,
    pushSubscribers: pushSubs.length,
    telegramSubscribers: tgStats.subscribers,
    telegramAdminBindings: tgStats.adminBindings,
    telegramBotUsername: tgStats.botUsername,
    registeredUsers,
  });
}

export async function POST(req: NextRequest) {
  const pin = req.headers.get("x-dolly-admin-pin");
  if (!(await verifyAdminPin(pin))) {
    return NextResponse.json({ error: "Invalid Admin PIN" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      newPin?: string;
      liveOverride?: "auto" | "live_dolly" | "live_room" | "offline";
      manualDollyLive?: boolean;
      manualRoomLive?: boolean;
      callAvailability?: CallAvailabilityMode;
      muteAdminTelegramAlerts?: boolean;
      announcement?: string;
      broadcastChannel?: "dolly" | "room";
      customBroadcast?: {
        title?: string;
        body?: string;
        url?: string;
      };
    };

    let broadcastResult: {
      sent: number;
      failed: number;
      total?: number;
      telegramSent?: number;
      telegramTotal?: number;
    } | null = null;

    if (body.customBroadcast?.body?.trim()) {
      const payload = {
        title: body.customBroadcast.title?.trim() || "💕 ประกาศจาก VJ Dolly",
        body: body.customBroadcast.body.trim(),
        url: body.customBroadcast.url?.trim() || "https://vj-dolly.vercel.app",
      };
      const [pushRes, tgRes] = await Promise.all([
        broadcastCustomNotification(payload),
        broadcastTelegramAnnouncement(payload),
      ]);
      broadcastResult = {
        sent: pushRes.sent,
        failed: pushRes.failed,
        total: pushRes.total,
        telegramSent: tgRes.sent,
        telegramTotal: tgRes.total,
      };
    } else if (body.broadcastChannel) {
      const [pushRes, tgRes] = await Promise.all([
        broadcastLiveNotification(body.broadcastChannel),
        broadcastTelegramLive(body.broadcastChannel),
      ]);
      broadcastResult = {
        sent: pushRes.sent,
        failed: pushRes.failed,
        telegramSent: tgRes.sent,
        telegramTotal: tgRes.total,
      };
    }

    const announcementToSave =
      body.announcement !== undefined
        ? body.announcement
        : body.customBroadcast?.body?.trim()
          ? `${body.customBroadcast.title?.trim() || "💕 ประกาศจาก VJ Dolly"}: ${body.customBroadcast.body.trim()}`
          : undefined;

    const updated = await updateAdminSettings({
      adminPin: body.newPin,
      liveOverride: body.liveOverride,
      manualDollyLive: body.manualDollyLive,
      manualRoomLive: body.manualRoomLive,
      callAvailability: body.callAvailability,
      muteAdminTelegramAlerts: body.muteAdminTelegramAlerts,
      announcement: announcementToSave,
    });

    invalidateLiveStatusCache();

    return NextResponse.json({
      ok: true,
      liveOverride: updated.liveOverride,
      manualDollyLive: Boolean(updated.manualDollyLive),
      manualRoomLive: Boolean(updated.manualRoomLive),
      callAvailability: updated.callAvailability ?? "online",
      muteAdminTelegramAlerts: Boolean(updated.muteAdminTelegramAlerts),
      announcement: updated.announcement ?? "",
      pinChanged: Boolean(body.newPin && body.newPin.trim().length >= 4),
      broadcastResult,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update Admin settings" },
      { status: 500 }
    );
  }
}
