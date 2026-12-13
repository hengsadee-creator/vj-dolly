import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const GOOGLE_STATE_COOKIE = "vj_dolly_google_oauth_state";

function getGoogleOAuthClientId(): string {
  return (
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ||
    ""
  );
}

/**
 * Initiates real Google Account OAuth 2.0 Authorization Code flow.
 * Redirects visitor straight to Google's official account picker (accounts.google.com).
 */
export async function GET(req: NextRequest) {
  const clientId = getGoogleOAuthClientId();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";

  if (!clientId || !clientSecret) {
    const fallbackUrl = new URL("/profile?google_oauth=unconfigured", req.url);
    return NextResponse.redirect(fallbackUrl);
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
    req.nextUrl.origin;
  const redirectUri = `${origin}/api/auth/google/callback`;

  const nextPath = req.nextUrl.searchParams.get("next") || "/profile";
  const safeNext = nextPath.startsWith("/") ? nextPath : "/profile";
  const lang = req.nextUrl.searchParams.get("lang") || "th";

  const nonce = crypto.randomBytes(16).toString("hex");
  const statePayload = Buffer.from(
    JSON.stringify({ nonce, next: safeNext, lang }),
    "utf8"
  ).toString("base64url");

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("prompt", "select_account");
  authUrl.searchParams.set("access_type", "online");
  authUrl.searchParams.set("state", statePayload);

  const res = NextResponse.redirect(authUrl);
  res.cookies.set(GOOGLE_STATE_COOKIE, nonce, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
