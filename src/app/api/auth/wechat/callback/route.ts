import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import {
  saveChannelSubscriber,
  SESSION_COOKIE_NAME,
  signSessionToken,
  type SessionFanUser,
} from "@/lib/session";
import { exchangeWeChatOAuthCode } from "@/lib/wechat";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const savedState = req.cookies.get("vj_dolly_wechat_state")?.value ?? "";
  const origin = req.nextUrl.origin;

  if (!code || !savedState || state !== savedState) {
    return NextResponse.redirect(`${origin}/?auth_error=wechat_state`);
  }

  const profile = await exchangeWeChatOAuthCode(code);
  if (!profile) {
    return NextResponse.redirect(`${origin}/?auth_error=wechat_exchange`);
  }

  const langPart: SupportedLang =
    (state.split(":")[1] as SupportedLang | undefined) ?? "zh-CN";

  await saveChannelSubscriber({
    channel: "wechat",
    recipientId: profile.openid,
    name: profile.nickname,
    lang: langPart,
    notifyDolly: true,
    notifyRoom: true,
    updatedAt: new Date().toISOString(),
  });

  const user: SessionFanUser = {
    mode: "wechat",
    id: `wx:${profile.openid}`,
    name: profile.nickname,
    wechatOpenId: profile.openid,
    picture: profile.headimgurl,
    lang: langPart,
    signedInAt: new Date().toISOString(),
  };

  const res = NextResponse.redirect(`${origin}/?auth=wechat_ok`);
  res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  res.cookies.set("vj_dolly_wechat_state", "", { path: "/", maxAge: 0 });
  return res;
}
