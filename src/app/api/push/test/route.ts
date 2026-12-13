import { NextRequest, NextResponse } from "next/server";
import type { PushSubscription } from "web-push";
import type { SupportedLang } from "@/i18n/types";
import { sendCustomSinglePush, sendSinglePush } from "@/lib/web-push";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      subscription?: PushSubscription;
      channel?: "dolly" | "room";
      lang?: SupportedLang;
      title?: string;
      body?: string;
      url?: string;
    };

    if (!body.subscription?.endpoint) {
      return NextResponse.json(
        { ok: false, error: "Missing PushSubscription" },
        { status: 400 }
      );
    }

    if (body.title && body.body) {
      const customResult = await sendCustomSinglePush(body.subscription, {
        title: body.title,
        body: body.body,
        url: body.url || "https://vj-dolly.vercel.app",
      });
      return NextResponse.json(customResult, {
        status: customResult.ok ? 200 : 400,
      });
    }

    const result = await sendSinglePush(
      {
        endpoint: body.subscription.endpoint,
        subscription: body.subscription,
        lang: body.lang ?? "th",
        notifyDolly: true,
        notifyRoom: true,
        notifyPreLive: true,
        updatedAt: new Date().toISOString(),
      },
      body.channel === "room" ? "room" : "dolly"
    );

    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Test push failed",
      },
      { status: 500 }
    );
  }
}
