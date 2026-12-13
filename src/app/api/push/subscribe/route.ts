import { NextRequest, NextResponse } from "next/server";
import type { PushSubscription } from "web-push";
import { SUPPORTED_LANG_CODES } from "@/i18n/dictionaries";
import type { SupportedLang } from "@/i18n/types";
import {
  removeFanSubscription,
  saveFanSubscription,
} from "@/lib/push-store";
import { getVapidConfig } from "@/lib/web-push";

export const dynamic = "force-dynamic";

const ALLOWED_LANGS = new Set<SupportedLang>(SUPPORTED_LANG_CODES);

export async function GET() {
  const cfg = getVapidConfig();
  return NextResponse.json(
    {
      configured: cfg.isConfigured,
      publicKey: cfg.publicKey || null,
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      subscription?: PushSubscription;
      fanId?: string;
      lang?: string;
      notifyDolly?: boolean;
      notifyRoom?: boolean;
      notifyPreLive?: boolean;
      userEmail?: string;
      userName?: string;
    };

    const sub = body.subscription;
    if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
      return NextResponse.json(
        { error: "Invalid PushSubscription payload" },
        { status: 400 }
      );
    }

    const lang: SupportedLang = ALLOWED_LANGS.has(body.lang as SupportedLang)
      ? (body.lang as SupportedLang)
      : "th";

    await saveFanSubscription({
      endpoint: sub.endpoint,
      subscription: sub,
      fanId: body.fanId?.slice(0, 80),
      lang,
      notifyDolly: body.notifyDolly ?? true,
      notifyRoom: body.notifyRoom ?? true,
      notifyPreLive: body.notifyPreLive ?? true,
      userEmail: body.userEmail?.slice(0, 160),
      userName: body.userName?.slice(0, 100),
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      vapidConfigured: getVapidConfig().isConfigured,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save subscription",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = (await req.json()) as { endpoint?: string };
    if (!body.endpoint) {
      return NextResponse.json(
        { error: "Missing endpoint" },
        { status: 400 }
      );
    }
    await removeFanSubscription(body.endpoint);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to unsubscribe" },
      { status: 500 }
    );
  }
}
