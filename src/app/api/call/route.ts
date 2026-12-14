import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import {
  clearCallSubtitles,
  getAdminSettings,
  getPrivateThread,
  listAllThreadsForDollyAdmin,
  savePrivateThread,
  verifyAdminPin,
  type CallAvailabilityMode,
  type LiveCallSubtitle,
  type PrivateFanThread,
} from "@/lib/chat-store";
import {
  appendEphemeralSubtitle,
  readEphemeralSubtitles,
  SAFE_ROOM_ID,
  wipeEphemeralRoom,
} from "@/lib/ephemeral-call-rooms";
import { notifyTelegramAdmins, notifyTelegramFan } from "@/lib/telegram";
import { translateText } from "@/lib/translate";
import { sendFanPersonalPush } from "@/lib/web-push";

export const dynamic = "force-dynamic";

const SAFE_FAN_ID = /^[a-zA-Z0-9:_-]{4,80}$/;
const ACTIVE_CALL_STALE_MS = 30 * 60 * 1000;
const RINGING_QUEUE_STALE_MS = 15 * 60 * 1000;

interface QueueStatusSnapshot {
  dollyBusy: boolean;
  dollyOnAnotherCall: boolean;
  callAvailability: CallAvailabilityMode;
  queuePosition: number;
  waitingCount: number;
  muteAdminTelegramAlerts: boolean;
}

async function computeQueueStatus(
  targetFanId: string
): Promise<QueueStatusSnapshot> {
  const [threads, settings] = await Promise.all([
    listAllThreadsForDollyAdmin(),
    getAdminSettings(),
  ]);
  const nowMs = Date.now();

  const activeOther = threads.some((t) => {
    if (t.fan.fanId === targetFanId) return false;
    if (t.callSession?.status !== "active") return false;
    const updatedMs = Date.parse(t.callSession.updatedAt || t.lastActivityAt);
    return Number.isFinite(updatedMs)
      ? nowMs - updatedMs < ACTIVE_CALL_STALE_MS
      : true;
  });

  const ringingCallers = threads
    .filter((t) => {
      if (t.callSession?.status !== "ringing") return false;
      if (t.callSession.initiatedBy === "dolly") return false;
      const updatedMs = Date.parse(
        t.callSession.updatedAt || t.callSession.startedAt || t.lastActivityAt
      );
      return Number.isFinite(updatedMs)
        ? nowMs - updatedMs < RINGING_QUEUE_STALE_MS
        : true;
    })
    .sort((a, b) =>
      (a.callSession?.startedAt || a.lastActivityAt).localeCompare(
        b.callSession?.startedAt || b.lastActivityAt
      )
    );

  const myIndex = ringingCallers.findIndex((t) => t.fan.fanId === targetFanId);
  const callAvailability: CallAvailabilityMode =
    settings.callAvailability ?? "online";

  return {
    dollyBusy: activeOther || callAvailability === "busy",
    dollyOnAnotherCall: activeOther,
    callAvailability,
    queuePosition: myIndex >= 0 ? myIndex + 1 : 0,
    waitingCount: ringingCallers.length,
    muteAdminTelegramAlerts: Boolean(settings.muteAdminTelegramAlerts),
  };
}

export async function GET(req: NextRequest) {
  const fanId = req.nextUrl.searchParams.get("fanId")?.trim() ?? "";
  const requestedRoomId =
    req.nextUrl.searchParams.get("callRoomId")?.trim() ?? "";

  if (!SAFE_FAN_ID.test(fanId)) {
    return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
  }

  const [thread, queue] = await Promise.all([
    getPrivateThread(fanId),
    computeQueueStatus(fanId),
  ]);
  const sess = thread?.callSession ?? null;
  const activeRoomId = sess?.callRoomId ?? sess?.callId;

  // Strict 1-on-1 Room Isolation:
  // ONLY return ephemeral subtitles if the call is live/ringing AND callRoomId matches the exact active room.
  const canReadCaptions = Boolean(
    sess &&
      (sess.status === "ringing" || sess.status === "active") &&
      activeRoomId &&
      requestedRoomId &&
      requestedRoomId === activeRoomId
  );

  return NextResponse.json({
    callSession: sess,
    subtitles: canReadCaptions ? readEphemeralSubtitles(activeRoomId) : [],
    dollyBusy: queue.dollyBusy,
    dollyOnAnotherCall: queue.dollyOnAnotherCall,
    callAvailability: queue.callAvailability,
    queuePosition: queue.queuePosition,
    waitingCount: queue.waitingCount,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?:
        | "request"
        | "accept"
        | "heartbeat"
        | "decline"
        | "subtitle"
        | "end"
        | "clear";
      fanId?: string;
      fanName?: string;
      fanAvatar?: string;
      fanLang?: SupportedLang;
      provider?: string;
      peerId?: string;
      callRoomId?: string;
      speaker?: "fan" | "dolly";
      text?: string;
      preTranslatedText?: string;
      subtitleId?: string;
      sourceLang?: SupportedLang;
      targetLang?: SupportedLang;
    };

    const fanId = (body.fanId ?? "").trim();
    if (!SAFE_FAN_ID.test(fanId)) {
      return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
    }

    const adminPin = req.headers.get("x-dolly-admin-pin");
    const isAdminAction =
      body.speaker === "dolly" ||
      body.action === "clear" ||
      body.action === "decline";
    if (isAdminAction && !(await verifyAdminPin(adminPin))) {
      return NextResponse.json({ error: "Admin PIN required" }, { status: 401 });
    }

    const now = new Date().toISOString();
    const existing = await getPrivateThread(fanId);

    const baseThread: PrivateFanThread = existing ?? {
      fan: {
        fanId,
        name: (body.fanName ?? "Dolly's Fan").slice(0, 60),
        avatar: body.fanAvatar,
        lang: body.fanLang ?? "en",
        provider: body.provider ?? "guest",
        updatedAt: now,
      },
      messages: [],
      unreadForDolly: 0,
      lastActivityAt: now,
    };

    if (body.fanLang) {
      baseThread.fan.lang = body.fanLang;
      baseThread.fan.updatedAt = now;
    }
    if (body.fanName?.trim()) {
      baseThread.fan.name = body.fanName.trim().slice(0, 60);
      baseThread.fan.updatedAt = now;
    }
    if (body.fanAvatar) {
      baseThread.fan.avatar = body.fanAvatar;
    }

    // 1. Ephemeral 1-on-1 Live Subtitle Sync (100% Free, Zero API Keys, NEVER saved to DB!)
    if (body.action === "subtitle" && body.text?.trim()) {
      const speaker = body.speaker === "dolly" ? "dolly" : "fan";
      const sourceLang: SupportedLang =
        speaker === "dolly"
          ? body.sourceLang ?? "th"
          : body.sourceLang ?? baseThread.fan.lang ?? "en";
      const targetLang: SupportedLang =
        body.targetLang ??
        (speaker === "dolly" ? baseThread.fan.lang ?? "en" : "th");

      const roomId =
        (body.callRoomId && SAFE_ROOM_ID.test(body.callRoomId)
          ? body.callRoomId
          : baseThread.callSession?.callRoomId ??
            baseThread.callSession?.callId) || crypto.randomUUID();

      const cleanText = body.text.trim().slice(0, 400);
      const clientPreTranslated = body.preTranslatedText?.trim().slice(0, 400);

      // Use client-side free Google MT result when provided; otherwise zero-key server MT fallback
      let translatedText = cleanText;
      if (sourceLang === targetLang) {
        translatedText = cleanText;
      } else if (clientPreTranslated) {
        translatedText = clientPreTranslated;
      } else {
        const tr = await translateText({
          text: cleanText,
          sourceLang,
          targetLang,
        });
        translatedText = tr.translatedText || cleanText;
      }

      const safeSubId =
        body.subtitleId && /^[a-zA-Z0-9_-]{6,48}$/.test(body.subtitleId)
          ? body.subtitleId
          : `sub_${crypto.randomBytes(5).toString("hex")}`;

      const sub: LiveCallSubtitle = {
        id: safeSubId,
        callRoomId: roomId,
        speaker,
        originalText: cleanText,
        translatedText,
        sourceLang,
        targetLang,
        createdAt: now,
      };

      const subtitles = appendEphemeralSubtitle(roomId, sub);
      return NextResponse.json({
        ok: true,
        callRoomId: roomId,
        subtitle: sub,
        subtitles,
      });
    }

    // 2. Keep-alive Heartbeat for continuous waiting queue & active 1-on-1 calls
    if (body.action === "heartbeat") {
      const sess = baseThread.callSession;
      const roomMatches =
        !body.callRoomId ||
        !sess?.callRoomId ||
        sess.callRoomId === body.callRoomId ||
        sess.callId === body.callRoomId;

      if (
        sess &&
        (sess.status === "ringing" || sess.status === "active") &&
        roomMatches
      ) {
        baseThread.callSession = {
          ...sess,
          ...(body.peerId?.trim() && sess.status === "ringing"
            ? { callerPeerId: body.peerId.trim().slice(0, 120) }
            : {}),
          updatedAt: now,
        };
        await savePrivateThread(baseThread);
      }

      const queue = await computeQueueStatus(fanId);
      return NextResponse.json({
        ok: true,
        callSession: baseThread.callSession ?? null,
        dollyBusy: queue.dollyBusy,
        dollyOnAnotherCall: queue.dollyOnAnotherCall,
        callAvailability: queue.callAvailability,
        queuePosition: queue.queuePosition,
        waitingCount: queue.waitingCount,
      });
    }

    // 3. Request outgoing call -> Generate unique single-use UUID v4 callRoomId & wipe any old room!
    if (body.action === "request") {
      const previousRoomId =
        baseThread.callSession?.callRoomId ?? baseThread.callSession?.callId;
      wipeEphemeralRoom(previousRoomId);

      const caller = body.speaker === "dolly" ? "dolly" : "fan";
      const callRoomId = crypto.randomUUID();

      baseThread.callSession = {
        callId: callRoomId,
        callRoomId,
        fanId,
        initiatedBy: caller,
        callerPeerId: body.peerId?.trim().slice(0, 120),
        calleePeerId: undefined,
        status: "ringing",
        startedAt: now,
        updatedAt: now,
        fanCandidates: [],
        dollyCandidates: [],
        subtitles: [],
      };
      baseThread.lastActivityAt = now;
      await Promise.all([
        savePrivateThread(baseThread),
        clearCallSubtitles(fanId),
      ]);

      const queue = await computeQueueStatus(fanId);

      const siteUrl =
        process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
        "https://vj-dolly.vercel.app";

      if (caller === "dolly") {
        await Promise.allSettled([
          sendFanPersonalPush({
            fanId,
            title: "📹 VJ Dolly is calling you! 💕",
            body: "Tap to answer your live 1-on-1 video call with VJ Dolly now.",
            url: `${siteUrl}/call`,
            tag: "vj-dolly-incoming-call",
          }),
          notifyTelegramFan({
            fanId,
            title: "📹 VJ Dolly is calling you! 💕",
            body: "Tap below to join your live 1-on-1 video call with real-time subtitles!",
            url: `${siteUrl}/call`,
            buttonLabel: "📹 Answer Video Call",
          }),
        ]);
      } else if (
        !queue.muteAdminTelegramAlerts &&
        queue.callAvailability !== "offline"
      ) {
        const queueNote =
          queue.waitingCount > 1
            ? ` (คิวรอสายตอนนี้ ${queue.waitingCount} คน)`
            : "";
        await notifyTelegramAdmins({
          title: `📹 ${baseThread.fan.name} (${baseThread.fan.lang.toUpperCase()}) กำลังวิดีโอคอลหาดอลลี่!${queueNote}`,
          body: "แตะปุ่มด้านล่างเพื่อเปิดแอป Dolly VJ Studio เลือกรับสายวิดีโอคอลสดพร้อมแปลไทยทันที",
          url: `${siteUrl}/vj-app`,
          buttonLabel: "📹 เปิด Dolly VJ Studio รับสาย",
        }).catch(() => {});
      }

      return NextResponse.json({
        ok: true,
        callRoomId,
        callSession: baseThread.callSession,
        dollyBusy: queue.dollyBusy,
        dollyOnAnotherCall: queue.dollyOnAnotherCall,
        callAvailability: queue.callAvailability,
        queuePosition: queue.queuePosition,
        waitingCount: queue.waitingCount,
      });
    }

    // 4. Accept incoming call -> binds callee to exact unique callRoomId
    if (body.action === "accept" && baseThread.callSession) {
      const roomId =
        baseThread.callSession.callRoomId ??
        baseThread.callSession.callId ??
        crypto.randomUUID();

      baseThread.callSession = {
        ...baseThread.callSession,
        callRoomId: roomId,
        status: "active",
        calleePeerId: body.peerId?.trim().slice(0, 120),
        updatedAt: now,
        subtitles: [],
      };
      baseThread.lastActivityAt = now;
      await savePrivateThread(baseThread);
      return NextResponse.json({
        ok: true,
        callRoomId: roomId,
        callSession: baseThread.callSession,
      });
    }

    // 5. End or Decline call -> Immediately wipe ALL ephemeral room subtitles so zero history leaks!
    if (
      (body.action === "end" || body.action === "decline") &&
      baseThread.callSession
    ) {
      const roomId =
        baseThread.callSession.callRoomId ?? baseThread.callSession.callId;
      wipeEphemeralRoom(roomId);
      if (body.callRoomId) wipeEphemeralRoom(body.callRoomId);

      baseThread.callSession = {
        ...baseThread.callSession,
        status: "ended",
        updatedAt: now,
        subtitles: [],
      };
      await Promise.all([
        savePrivateThread(baseThread),
        clearCallSubtitles(fanId),
      ]);
      return NextResponse.json({ ok: true, callSession: baseThread.callSession });
    }

    // 6. Clear call session from queue (Admin only)
    if (body.action === "clear") {
      const roomId =
        baseThread.callSession?.callRoomId ?? baseThread.callSession?.callId;
      wipeEphemeralRoom(roomId);
      baseThread.callSession = undefined;
      await Promise.all([
        savePrivateThread(baseThread),
        clearCallSubtitles(fanId),
      ]);
      return NextResponse.json({ ok: true, callSession: null });
    }

    return NextResponse.json({
      ok: true,
      callSession: baseThread.callSession ?? null,
    });
  } catch {
    return NextResponse.json({ error: "Call signaling error" }, { status: 500 });
  }
}
