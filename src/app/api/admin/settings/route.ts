import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSettings,
  updateAdminSettings,
  verifyAdminPin,
} from "@/lib/chat-store";
import { listFanSubscriptions } from "@/lib/push-store";
import { countRegisteredAccounts } from "@/lib/user-accounts";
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

  const [settings, pushSubs, registeredUsers] = await Promise.all([
    getAdminSettings(),
    listFanSubscriptions(),
    countRegisteredAccounts(),
  ]);

  return NextResponse.json({
    ok: true,
    liveOverride: settings.liveOverride,
    announcement: settings.announcement ?? "",
    updatedAt: settings.updatedAt,
    pushSubscribers: pushSubs.length,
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
      announcement?: string;
      broadcastChannel?: "dolly" | "room";
      customBroadcast?: {
        title?: string;
        body?: string;
        url?: string;
      };
    };

    let broadcastResult = null;
    if (body.customBroadcast?.body?.trim()) {
      broadcastResult = await broadcastCustomNotification({
        title: body.customBroadcast.title?.trim() || "💕 ประกาศจาก VJ Dolly",
        body: body.customBroadcast.body.trim(),
        url: body.customBroadcast.url?.trim() || "https://vj-dolly.vercel.app",
      });
    } else if (body.broadcastChannel) {
      broadcastResult = await broadcastLiveNotification(body.broadcastChannel);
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
      announcement: announcementToSave,
    });

    return NextResponse.json({
      ok: true,
      liveOverride: updated.liveOverride,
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
