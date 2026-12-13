import { PROFILE_CONFIG } from "@/config/profile";
import { DICTIONARIES } from "@/i18n/dictionaries";
import type { SupportedLang } from "@/i18n/types";
import { listChannelSubscribers } from "./session";

const GRAPH_VERSION = "v21.0";

export function getWhatsAppConfig() {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim() ?? "";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? "";
  const otpTemplateName =
    process.env.WHATSAPP_OTP_TEMPLATE_NAME?.trim() ?? "";
  const liveTemplateName =
    process.env.WHATSAPP_LIVE_TEMPLATE_NAME?.trim() ?? "";

  return {
    accessToken,
    phoneNumberId,
    otpTemplateName,
    liveTemplateName,
    isConfigured: Boolean(accessToken && phoneNumberId),
  };
}

async function callWhatsAppMessagesApi(payload: Record<string, unknown>) {
  const cfg = getWhatsAppConfig();
  if (!cfg.isConfigured) {
    return { ok: false, error: "WhatsApp Cloud API credentials not configured" };
  }

  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(
      cfg.phoneNumberId
    )}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        ...payload,
      }),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return {
      ok: false,
      error: `WhatsApp API ${res.status}: ${errText.slice(0, 200)}`,
    };
  }
  return { ok: true };
}

export async function sendWhatsAppOtpMessage(
  phoneDigits: string,
  otpCode: string,
  lang: SupportedLang = "th"
): Promise<{ ok: boolean; error?: string }> {
  const cfg = getWhatsAppConfig();
  if (!cfg.isConfigured) {
    return { ok: false, error: "WhatsApp Cloud API not configured" };
  }

  // Prefer approved Authentication Template if configured; otherwise send standard text message
  if (cfg.otpTemplateName) {
    return callWhatsAppMessagesApi({
      to: phoneDigits,
      type: "template",
      template: {
        name: cfg.otpTemplateName,
        language: { code: lang === "th" ? "th" : "en_US" },
        components: [
          {
            type: "body",
            parameters: [{ type: "text", text: otpCode }],
          },
        ],
      },
    });
  }

  const textBody =
    lang === "th"
      ? `💕 รหัสยืนยัน VJ Dolly Official ของคุณคือ: *${otpCode}* (หมดอายุใน 5 นาที)\nเมื่อยืนยันแล้ว คุณจะได้รับแจ้งเตือนเมื่อ VJ Dolly (@naomimouymumu) หรือห้อง @TOP-1919 ขึ้นไลฟ์!`
      : `💕 Your VJ Dolly Official verification code is: *${otpCode}* (expires in 5 minutes).\nOnce verified, you'll receive alerts when VJ Dolly (@naomimouymumu) or @TOP-1919 goes LIVE!`;

  return callWhatsAppMessagesApi({
    to: phoneDigits,
    type: "text",
    text: { body: textBody, preview_url: false },
  });
}

export async function broadcastWhatsAppLiveAlert(
  channel: "dolly" | "room"
): Promise<{ sent: number; failed: number; configured: boolean }> {
  const cfg = getWhatsAppConfig();
  if (!cfg.isConfigured) {
    return { sent: 0, failed: 0, configured: false };
  }

  const subscribers = await listChannelSubscribers("whatsapp");
  const targets = subscribers.filter((s) =>
    channel === "dolly" ? s.notifyDolly : s.notifyRoom
  );

  let sent = 0;
  let failed = 0;

  await Promise.all(
    targets.map(async (sub) => {
      const dict = DICTIONARIES[sub.lang] ?? DICTIONARIES.en;
      const title =
        channel === "dolly"
          ? dict.pwa.liveToastDollyTitle
          : dict.pwa.liveToastRoomTitle;
      const body =
        channel === "dolly"
          ? dict.pwa.liveToastDollyBody
          : dict.pwa.liveToastRoomBody;
      const liveUrl =
        channel === "dolly"
          ? `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`
          : `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`;

      const res = cfg.liveTemplateName
        ? await callWhatsAppMessagesApi({
            to: sub.recipientId,
            type: "template",
            template: {
              name: cfg.liveTemplateName,
              language: { code: sub.lang === "th" ? "th" : "en_US" },
              components: [
                {
                  type: "body",
                  parameters: [
                    { type: "text", text: title },
                    { type: "text", text: liveUrl },
                  ],
                },
              ],
            },
          })
        : await callWhatsAppMessagesApi({
            to: sub.recipientId,
            type: "text",
            text: {
              body: `${title}\n${body}\n\n👉 ${liveUrl}`,
              preview_url: true,
            },
          });

      if (res.ok) sent += 1;
      else failed += 1;
    })
  );

  return { sent, failed, configured: true };
}
