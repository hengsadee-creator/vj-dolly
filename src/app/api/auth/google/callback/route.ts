import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/session";
import { toSessionUser, upsertOAuthFanAccount } from "@/lib/user-accounts";

export const dynamic = "force-dynamic";

const GOOGLE_STATE_COOKIE = "vj_dolly_google_oauth_state";

interface GoogleTokenResponse {
  access_token?: string;
  id_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

/**
 * Real Google Account OAuth 2.0 Callback.
 * Exchanges authorization code for verified Google profile, saves to encrypted Cloud DB,
 * sets signed HttpOnly session cookie, and redirects back to the portal.
 */
export async function GET(req: NextRequest) {
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
    req.nextUrl.origin;

  const code = req.nextUrl.searchParams.get("code");
  const stateParam = req.nextUrl.searchParams.get("state");
  const errorParam = req.nextUrl.searchParams.get("error");
  const expectedNonce = req.cookies.get(GOOGLE_STATE_COOKIE)?.value;

  if (errorParam || !code || !stateParam || !expectedNonce) {
    return NextResponse.redirect(`${origin}/profile?google_error=cancelled`);
  }

  let nextPath = "/profile";
  let lang: SupportedLang = "th";
  try {
    const decoded = JSON.parse(
      Buffer.from(stateParam, "base64url").toString("utf8")
    ) as { nonce?: string; next?: string; lang?: SupportedLang };
    if (!decoded.nonce || decoded.nonce !== expectedNonce) {
      return NextResponse.redirect(`${origin}/profile?google_error=state`);
    }
    if (decoded.next && decoded.next.startsWith("/")) {
      nextPath = decoded.next;
    }
    if (decoded.lang) lang = decoded.lang;
  } catch {
    return NextResponse.redirect(`${origin}/profile?google_error=state`);
  }

  const clientId =
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ||
    "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
  const redirectUri = `${origin}/api/auth/google/callback`;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/profile?google_error=config`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(`${origin}/profile?google_error=token`);
    }

    const userInfoRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        cache: "no-store",
      }
    );
    const info = (await userInfoRes.json()) as GoogleUserInfo;
    if (!userInfoRes.ok || !info.email) {
      return NextResponse.redirect(`${origin}/profile?google_error=userinfo`);
    }

    const account = await upsertOAuthFanAccount({
      provider: "google",
      identifier: info.email,
      name: info.name || info.email.split("@")[0],
      picture: info.picture,
      lang,
    });

    const sessionUser = toSessionUser(account);
    const res = NextResponse.redirect(`${origin}${nextPath}?google_signed_in=1`);
    res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(sessionUser), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    res.cookies.set(GOOGLE_STATE_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return res;
  } catch {
    return NextResponse.redirect(`${origin}/profile?google_error=failed`);
  }
}
