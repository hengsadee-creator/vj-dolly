import { NextRequest, NextResponse } from "next/server";
import type { SupportedLang } from "@/i18n/types";
import { createWhatsAppOtp, normalizePhoneE164 } from "@/lib/session";
import { getWhatsAppConfig, sendWhatsAppOtpMessage } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      phone?: string;
      lang?: SupportedLang;
    };

    const phoneDigits = normalizePhoneE164(body.phone ?? "");
    if (phoneDigits.length < 8 || phoneDigits.length > 16) {
      return NextResponse.json(
        { error: "Please enter a valid WhatsApp phone number with country code." },
        { status: 400 }
      );
    }

    const cfg = getWhatsAppConfig();
    if (!cfg.isConfigured) {
      return NextResponse.json(
        {
          ok: false,
          configured: false,
          error:
            "WhatsApp Cloud API credentials (WHATSAPP_ACCESS_TOKEN & WHATSAPP_PHONE_NUMBER_ID) are not configured on server yet.",
        },
        { status: 503 }
      );
    }

    const otp = await createWhatsAppOtp(phoneDigits);
    const sendRes = await sendWhatsAppOtpMessage(
      phoneDigits,
      otp,
      body.lang ?? "th"
    );

    if (!sendRes.ok) {
      return NextResponse.json(
        { ok: false, error: sendRes.error ?? "Failed to send WhatsApp OTP" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      phone: `+${phoneDigits}`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request" },
      { status: 400 }
    );
  }
}
