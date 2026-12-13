import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/session";
import { toSessionUser, upsertOAuthFanAccount } from "@/lib/user-accounts";

export const dynamic = "force-dynamic";

interface GoogleTokenInfo {
  aud?: string;
  sub?: string;
  email?: string;
  email_verified?: string;
  name?: string;
  picture?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { credential?: string };
    const credential = body.credential?.trim();
    if (!credential) {
      return NextResponse.json(
        { error: "Missing Google credential token" },
        { status: 400 }
      );
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(
        credential
      )}`,
      { cache: "no-store" }
    );

    if (!verifyRes.ok) {
      return NextResponse.json(
        { error: "Invalid Google ID token" },
        { status: 401 }
      );
    }

    const info = (await verifyRes.json()) as GoogleTokenInfo;
    const expectedClientId =
      process.env.GOOGLE_CLIENT_ID?.trim() ||
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
    if (expectedClientId && info.aud !== expectedClientId) {
      return NextResponse.json(
        { error: "Google token audience mismatch" },
        { status: 401 }
      );
    }

    if (!info.email || !info.sub) {
      return NextResponse.json(
        { error: "Google account email missing" },
        { status: 400 }
      );
    }

    const account = await upsertOAuthFanAccount({
      provider: "google",
      identifier: info.email,
      name: info.name ?? info.email.split("@")[0],
      picture: info.picture,
    });
    const sessionUser = toSessionUser(account);

    const res = NextResponse.json({
      ok: true,
      user: {
        fanId: account.fanId,
        sub: info.sub,
        email: info.email,
        name: account.name,
        picture: account.picture ?? "",
      },
    });
    res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(sessionUser), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to verify Google Sign-In" },
      { status: 500 }
    );
  }
}
