import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSettings,
  updateAdminSettings,
  verifyAdminPin,
} from "@/lib/chat-store";
import { listFanSubscriptions } from "@/lib/push-store";
import { countRegisteredAccounts } from "@/lib/user-accounts";
import { broadcastLiveNotification } from "@/lib/web-push";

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
    };

    let broadcastResult = null;
    if (body.broadcastChannel) {
      broadcastResult = await broadcastLiveNotification(body.broadcastChannel);
    }

    const updated = await updateAdminSettings({
      adminPin: body.newPin,
      liveOverride: body.liveOverride,
      announcement: body.announcement,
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
