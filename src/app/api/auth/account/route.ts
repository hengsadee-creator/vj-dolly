import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import { getPrivateThread, savePrivateThread } from "@/lib/chat-store";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session";
import {
  registerOrLoginFanAccount,
  toSessionUser,
  updateStoredFanAccountProfile,
} from "@/lib/user-accounts";

export const dynamic = "force-dynamic";

/**
 * Real Account Register / Login for Gmail (Email), WhatsApp Phone, or WeChat ID + Password.
 * Persists securely in encrypted Vercel Blob Cloud DB + sets HttpOnly signed session cookie.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "register" | "login";
      provider?: "google" | "whatsapp" | "wechat";
      identifier?: string;
      password?: string;
      name?: string;
      lang?: SupportedLang;
    };

    const provider =
      body.provider === "whatsapp" || body.provider === "wechat"
        ? body.provider
        : "google";
    const action = body.action === "login" ? "login" : "register";

    const result = await registerOrLoginFanAccount({
      action,
      provider,
      identifier: body.identifier ?? "",
      password: body.password ?? "",
      name: body.name,
      lang: body.lang,
    });

    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 400 }
      );
    }

    const sessionUser = toSessionUser(result.account);
    const res = NextResponse.json({
      ok: true,
      user: {
        fanId: result.account.fanId,
        mode: result.account.provider,
        name: result.account.name,
        bio: result.account.bio,
        email: sessionUser.email,
        phone: sessionUser.phone,
        wechatOpenId: sessionUser.wechatOpenId,
        picture: result.account.picture,
        signedInAt: result.account.updatedAt,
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
      { ok: false, error: "Unable to process account login right now." },
      { status: 500 }
    );
  }
}

/**
 * Updates logged-in user's display name, custom uploaded avatar, and bio in Cloud DB
 * AND syncs immediately into their private VJ Dolly chat thread!
 */
export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      fanId?: string;
      name?: string;
      picture?: string;
      bio?: string;
      lang?: SupportedLang;
    };

    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const cookieUser = verifySessionToken(token);
    const targetFanId = cookieUser?.id || body.fanId?.trim();
    if (!targetFanId) {
      return NextResponse.json({ ok: false, error: "Not signed in" }, { status: 401 });
    }

    const updated = await updateStoredFanAccountProfile({
      fanId: targetFanId,
      name: body.name,
      picture: body.picture,
      bio: body.bio,
      lang: body.lang,
    });

    // Also update their private chat thread metadata so Dolly sees the new name & avatar immediately
    const thread = await getPrivateThread(targetFanId);
    if (thread) {
      if (body.name?.trim()) thread.fan.name = body.name.trim().slice(0, 60);
      if (body.picture !== undefined) thread.fan.avatar = body.picture;
      if (body.lang) thread.fan.lang = body.lang;
      thread.fan.updatedAt = new Date().toISOString();
      await savePrivateThread(thread);
    }

    if (updated) {
      const sessionUser = toSessionUser(updated);
      const res = NextResponse.json({ ok: true, user: sessionUser });
      res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(sessionUser), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return res;
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to save profile" },
      { status: 500 }
    );
  }
}
