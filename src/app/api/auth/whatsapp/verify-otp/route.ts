import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import {
  normalizePhoneE164,
  saveChannelSubscriber,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyWhatsAppOtp,
  type SessionFanUser,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      phone?: string;
      code?: string;
      name?: string;
      lang?: SupportedLang;
    };

    const phoneDigits = normalizePhoneE164(body.phone ?? "");
    const code = (body.code ?? "").trim();

    if (!phoneDigits || code.length !== 6) {
      return NextResponse.json(
        { error: "Please enter the 6-digit WhatsApp verification code." },
        { status: 400 }
      );
    }

    const valid = await verifyWhatsAppOtp(phoneDigits, code);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid or expired verification code." },
        { status: 401 }
      );
    }

    const lang = body.lang ?? "th";
    const displayName = body.name?.trim() || `+${phoneDigits}`;

    await saveChannelSubscriber({
      channel: "whatsapp",
      recipientId: phoneDigits,
      name: displayName,
      lang,
      notifyDolly: true,
      notifyRoom: true,
      updatedAt: new Date().toISOString(),
    });

    const user: SessionFanUser = {
      mode: "whatsapp",
      id: `wa:${phoneDigits}`,
      name: displayName,
      phone: `+${phoneDigits}`,
      lang,
      signedInAt: new Date().toISOString(),
    };

    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE_NAME, signSessionToken(user), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to verify WhatsApp OTP" },
      { status: 500 }
    );
  }
}
