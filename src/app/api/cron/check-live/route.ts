import { NextRequest, NextResponse } from "next/server";
import {
  getLiveBroadcastState,
  setLiveBroadcastState,
} from "@/lib/push-store";
import { getLiveStatus } from "@/lib/tiktok-live";
import { broadcastLiveNotification } from "@/lib/web-push";

export const dynamic = "force-dynamic";

const COOLDOWN_MS = 30 * 60 * 1000; // Prevent duplicate push spam within 30 minutes per channel

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    const querySecret = req.nextUrl.searchParams.get("secret");
    if (authHeader !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const live = await getLiveStatus();
  const prevState = await getLiveBroadcastState();
  const now = Date.now();

  let dollyBroadcast = null;
  let roomBroadcast = null;

  const nextState = { ...prevState };

  // Broadcast to every subscribed phone when VJ Dolly transitions offline -> LIVE
  if (
    live.dolly.isLive &&
    !prevState.dollyWasLive &&
    now - prevState.lastDollyNotifiedAt > COOLDOWN_MS
  ) {
    dollyBroadcast = await broadcastLiveNotification("dolly");
    nextState.lastDollyNotifiedAt = now;
  }

  // Broadcast to every subscribed phone when Room TOP-1919 transitions offline -> LIVE
  if (
    live.room.isLive &&
    !prevState.roomWasLive &&
    now - prevState.lastRoomNotifiedAt > COOLDOWN_MS
  ) {
    roomBroadcast = await broadcastLiveNotification("room");
    nextState.lastRoomNotifiedAt = now;
  }

  nextState.dollyWasLive = live.dolly.isLive;
  nextState.roomWasLive = live.room.isLive;
  await setLiveBroadcastState(nextState);

  return NextResponse.json({
    ok: true,
    checkedAt: live.checkedAt,
    dollyLive: live.dolly.isLive,
    roomLive: live.room.isLive,
    broadcasts: {
      dolly: dollyBroadcast,
      room: roomBroadcast,
    },
  });
}
