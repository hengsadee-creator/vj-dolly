import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import {
  clearCallSubtitles,
  getPrivateThread,
  savePrivateThread,
  verifyAdminPin,
  type LiveCallSubtitle,
  type PrivateFanThread,
} from "@/lib/chat-store";
import { notifyTelegramAdmins, notifyTelegramFan } from "@/lib/telegram";
import { translateText } from "@/lib/translate";
import { sendFanPersonalPush } from "@/lib/web-push";

export const dynamic = "force-dynamic";

const SAFE_FAN_ID = /^[a-zA-Z0-9:_-]{4,80}$/;
const SAFE_ROOM_ID = /^[a-zA-Z0-9_-]{8,80}$/;
const EPHEMERAL_ROOM_TTL_MS = 15 * 60 * 1000;

// Strictly ephemeral in-memory caption buffer keyed ONLY by unique single-use callRoomId (UUID v4).
// NEVER persisted to PostgreSQL or shared across callers/sessions.
const ephemeralRoomCaptions = new Map<
  string,
  { expiresAt: number; items: LiveCallSubtitle[] }
>();

function pruneExpiredRooms() {
  const now = Date.now();
  for (const [key, entry] of ephemeralRoomCaptions.entries()) {
    if (entry.expiresAt <= now) {
      ephemeralRoomCaptions.delete(key);
    }
  }
}

function appendEphemeralSubtitle(
  callRoomId: string,
  sub: LiveCallSubtitle
): LiveCallSubtitle[] {
  pruneExpiredRooms();
  const prev = ephemeralRoomCaptions.get(callRoomId)?.items ?? [];
  const next = [...prev, sub].slice(-20);
  ephemeralRoomCaptions.set(callRoomId, {
    expiresAt: Date.now() + EPHEMERAL_ROOM_TTL_MS,
    items: next,
  });
  return next;
}

function readEphemeralSubtitles(callRoomId?: string): LiveCallSubtitle[] {
  if (!callRoomId || !SAFE_ROOM_ID.test(callRoomId)) return [];
  pruneExpiredRooms();
  return ephemeralRoomCaptions.get(callRoomId)?.items ?? [];
}

function wipeEphemeralRoom(callRoomId?: string) {
  if (!callRoomId) return;
  ephemeralRoomCaptions.delete(callRoomId);
}

export async function GET(req: NextRequest) {
  const fanId = req.nextUrl.searchParams.get("fanId")?.trim() ?? "";
  const requestedRoomId =
    req.nextUrl.searchParams.get("callRoomId")?.trim() ?? "";

  if (!SAFE_FAN_ID.test(fanId)) {
    return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
  }

  const thread = await getPrivateThread(fanId);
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
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "request" | "accept" | "subtitle" | "end" | "clear";
      fanId?: string;
      fanName?: string;
      fanAvatar?: string;
      fanLang?: SupportedLang;
      provider?: string;
      peerId?: string;
      callRoomId?: string;
      speaker?: "fan" | "dolly";
      text?: string;
      sourceLang?: SupportedLang;
      targetLang?: SupportedLang;
    };

    const fanId = (body.fanId ?? "").trim();
    if (!SAFE_FAN_ID.test(fanId)) {
      return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
    }

    const adminPin = req.headers.get("x-dolly-admin-pin");
    const isAdminAction = body.speaker === "dolly" || body.action === "clear";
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

    // 1. Ephemeral 1-on-1 Live Subtitle Translation (STRICTLY in-memory per callRoomId, NEVER saved to DB!)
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

      // Thai-to-Thai (or same-language) bypass
      let translatedText = cleanText;
      if (sourceLang !== targetLang) {
        const tr = await translateText({
          text: cleanText,
          sourceLang,
          targetLang,
        });
        translatedText = tr.translatedText || cleanText;
      }

      const sub: LiveCallSubtitle = {
        id: `sub_${crypto.randomBytes(5).toString("hex")}`,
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

    // 2. Request outgoing call -> Generate unique single-use UUID v4 callRoomId & wipe any old room!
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
      } else {
        await notifyTelegramAdmins({
          title: `📹 ${baseThread.fan.name} (${baseThread.fan.lang.toUpperCase()}) กำลังวิดีโอคอลหาดอลลี่!`,
          body: "แตะปุ่มด้านล่างเพื่อเปิดแอป Dolly VJ Studio รับสายวิดีโอคอลสดพร้อมแปลไทยทันที",
          url: `${siteUrl}/vj-app`,
          buttonLabel: "📹 เปิด Dolly VJ Studio รับสาย",
        }).catch(() => {});
      }

      return NextResponse.json({
        ok: true,
        callRoomId,
        callSession: baseThread.callSession,
      });
    }

    // 3. Accept incoming call -> binds callee to exact unique callRoomId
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

    // 4. End call -> Immediately wipe ALL ephemeral room subtitles so zero history leaks!
    if (body.action === "end" && baseThread.callSession) {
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

    // 5. Clear call session from queue (Admin only)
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
