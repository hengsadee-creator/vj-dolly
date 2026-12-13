import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import {
  getPrivateThread,
  savePrivateThread,
  verifyAdminPin,
  type LiveCallSubtitle,
  type PrivateFanThread,
} from "@/lib/chat-store";
import { translateText } from "@/lib/translate";
import { sendFanPersonalPush } from "@/lib/web-push";

export const dynamic = "force-dynamic";

const SAFE_FAN_ID = /^[a-zA-Z0-9:_-]{4,80}$/;

export async function GET(req: NextRequest) {
  const fanId = req.nextUrl.searchParams.get("fanId")?.trim() ?? "";
  if (!SAFE_FAN_ID.test(fanId)) {
    return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
  }
  const thread = await getPrivateThread(fanId);
  return NextResponse.json({
    callSession: thread?.callSession ?? null,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "request" | "accept" | "ice" | "subtitle" | "end";
      fanId?: string;
      fanName?: string;
      fanAvatar?: string;
      fanLang?: SupportedLang;
      provider?: string;
      sdp?: string;
      candidate?: string;
      speaker?: "fan" | "dolly";
      text?: string;
      sourceLang?: SupportedLang;
    };

    const fanId = (body.fanId ?? "").trim();
    if (!SAFE_FAN_ID.test(fanId)) {
      return NextResponse.json({ error: "Invalid fanId" }, { status: 400 });
    }

    const adminPin = req.headers.get("x-dolly-admin-pin");
    const isAdminAction = body.speaker === "dolly";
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

    if (body.action === "request") {
      const caller = body.speaker === "dolly" ? "dolly" : "fan";
      baseThread.callSession = {
        callId: `call_${crypto.randomBytes(5).toString("hex")}`,
        fanId,
        initiatedBy: caller,
        status: "ringing",
        startedAt: now,
        updatedAt: now,
        offerSdp: body.sdp,
        fanCandidates: [],
        dollyCandidates: [],
        subtitles: [],
      };
      baseThread.lastActivityAt = now;
      await savePrivateThread(baseThread);

      // Ring fan's phone in the background if Dolly initiated the Video Call!
      if (caller === "dolly") {
        const siteUrl =
          process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
          "https://vj-dolly.vercel.app";
        void sendFanPersonalPush({
          fanId,
          title: "📞 VJ Dolly กำลังวิดีโอคอลหาคุณ! 💕",
          body: "แตะเพื่อรับสายวิดีโอคอลสดกับ VJ Dolly ตอนนี้เลย",
          url: `${siteUrl}/chat`,
          tag: "vj-dolly-incoming-call",
        });
      }

      return NextResponse.json({ ok: true, callSession: baseThread.callSession });
    }

    if (body.action === "accept" && baseThread.callSession) {
      baseThread.callSession = {
        ...baseThread.callSession,
        status: "active",
        answerSdp: body.sdp ?? baseThread.callSession.answerSdp,
        updatedAt: now,
      };
      baseThread.lastActivityAt = now;
      await savePrivateThread(baseThread);
      return NextResponse.json({ ok: true, callSession: baseThread.callSession });
    }

    if (body.action === "ice" && baseThread.callSession && body.candidate) {
      if (body.speaker === "dolly") {
        baseThread.callSession.dollyCandidates.push(body.candidate);
      } else {
        baseThread.callSession.fanCandidates.push(body.candidate);
      }
      baseThread.callSession.updatedAt = now;
      await savePrivateThread(baseThread);
      return NextResponse.json({ ok: true, callSession: baseThread.callSession });
    }

    if (body.action === "subtitle" && baseThread.callSession && body.text) {
      const speaker = body.speaker === "dolly" ? "dolly" : "fan";
      const sourceLang: SupportedLang =
        speaker === "dolly" ? "th" : body.sourceLang ?? baseThread.fan.lang;
      const targetLang: SupportedLang =
        speaker === "dolly" ? baseThread.fan.lang : "th";

      const tr = await translateText({
        text: body.text.trim().slice(0, 400),
        sourceLang,
        targetLang,
      });

      const sub: LiveCallSubtitle = {
        id: `sub_${crypto.randomBytes(5).toString("hex")}`,
        speaker,
        originalText: body.text.trim().slice(0, 400),
        translatedText: tr.translatedText || body.text.trim(),
        sourceLang,
        targetLang,
        createdAt: now,
      };

      baseThread.callSession.subtitles.push(sub);
      baseThread.callSession.updatedAt = now;
      await savePrivateThread(baseThread);
      return NextResponse.json({ ok: true, subtitle: sub, callSession: baseThread.callSession });
    }

    if (body.action === "end" && baseThread.callSession) {
      baseThread.callSession = {
        ...baseThread.callSession,
        status: "ended",
        updatedAt: now,
      };
      await savePrivateThread(baseThread);
      return NextResponse.json({ ok: true, callSession: baseThread.callSession });
    }

    return NextResponse.json({ ok: true, callSession: baseThread.callSession ?? null });
  } catch {
    return NextResponse.json({ error: "Call signaling error" }, { status: 500 });
  }
}
