import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { buildWeChatAuthorizeUrl } from "@/lib/wechat";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const lang = req.nextUrl.searchParams.get("lang") ?? "zh";
  const ua = req.headers.get("user-agent") ?? "";
  const isWeChatBrowser = /MicroMessenger/i.test(ua);

  const state = `${crypto.randomBytes(12).toString("hex")}:${lang}`;
  const redirectUri = `${origin}/api/auth/wechat/callback`;

  const authUrl = buildWeChatAuthorizeUrl({
    redirectUri,
    state,
    isWeChatBrowser,
  });

  if (!authUrl) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        error:
          "WeChat OAuth credentials (WECHAT_APP_ID & WECHAT_APP_SECRET) are not configured on server yet.",
      },
      { status: 503 }
    );
  }

  const res = NextResponse.redirect(authUrl);
  res.cookies.set("vj_dolly_wechat_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
