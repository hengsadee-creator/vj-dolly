import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import {
  appendCallSubtitle,
  clearCallSubtitles,
  getCallSubtitles,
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

export async function GET(req: NextRequest) {
  const fanId = req.nextUrl.searchParams.get("fanId")?.trim() ?? "";
  if (!SAFE_FAN_ID.test(fanId)) {
    return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
  }
  const [thread, subtitles] = await Promise.all([
    getPrivateThread(fanId),
    getCallSubtitles(fanId),
  ]);
  return NextResponse.json({
    callSession: thread?.callSession ?? null,
    subtitles,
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

    // Always keep fan profile metadata up to date when provided by caller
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

    // 1. Atomic live translated subtitle (two-way synced over PostgreSQL backup + PeerJS DataChannel)
    if (body.action === "subtitle" && body.text?.trim()) {
      const speaker = body.speaker === "dolly" ? "dolly" : "fan";
      const sourceLang: SupportedLang =
        speaker === "dolly"
          ? body.sourceLang ?? "th"
          : body.sourceLang ?? baseThread.fan.lang ?? "en";
      const targetLang: SupportedLang =
        body.targetLang ??
        (speaker === "dolly" ? baseThread.fan.lang ?? "en" : "th");

      const cleanText = body.text.trim().slice(0, 400);

      // Thai-to-Thai (or same-language) bypass — no unnecessary translation call!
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
        speaker,
        originalText: cleanText,
        translatedText,
        sourceLang,
        targetLang,
        createdAt: now,
      };

      const subtitles = await appendCallSubtitle(fanId, sub);
      return NextResponse.json({
        ok: true,
        subtitle: sub,
        subtitles,
      });
    }

    // 2. Request outgoing call (registers caller's live PeerJS ID & rings peer!)
    if (body.action === "request") {
      const caller = body.speaker === "dolly" ? "dolly" : "fan";
      baseThread.callSession = {
        callId: `call_${crypto.randomBytes(5).toString("hex")}`,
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
          body: "แตะปุ่มด้านล่างเพื่อเปิดหน้า Admin รับสายวิดีโอคอลสดพร้อมแปลภาษา 2 ทางทันที",
          url: `${siteUrl}/admin`,
          buttonLabel: "📹 เปิดหน้า Admin รับสาย",
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true, callSession: baseThread.callSession });
    }

    // 3. Accept incoming call (registers callee PeerJS ID & marks call active!)
    if (body.action === "accept" && baseThread.callSession) {
      baseThread.callSession = {
        ...baseThread.callSession,
        status: "active",
        calleePeerId: body.peerId?.trim().slice(0, 120),
        updatedAt: now,
      };
      baseThread.lastActivityAt = now;
      await savePrivateThread(baseThread);
      return NextResponse.json({ ok: true, callSession: baseThread.callSession });
    }

    // 4. End call cleanly
    if (body.action === "end" && baseThread.callSession) {
      baseThread.callSession = {
        ...baseThread.callSession,
        status: "ended",
        updatedAt: now,
      };
      await savePrivateThread(baseThread);
      return NextResponse.json({ ok: true, callSession: baseThread.callSession });
    }

    // 5. Clear call session from queue (Admin only)
    if (body.action === "clear") {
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
