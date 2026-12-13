import * as webpush from "web-push";
import { PROFILE_CONFIG } from "@/config/profile";
import { DICTIONARIES } from "@/i18n/dictionaries";
import type { SupportedLang } from "@/i18n/types";
import {
  listFanSubscriptions,
  removeFanSubscription,
  type StoredFanSubscription,
} from "./push-store";

export interface PushBroadcastResult {
  sent: number;
  failed: number;
  removedExpired: number;
  configured: boolean;
}

export function getVapidConfig() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? "";
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim() ?? "";
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:vjdolly-portal@example.com";

  return {
    publicKey,
    privateKey,
    subject,
    isConfigured: Boolean(publicKey && privateKey),
  };
}

function initWebPush(): boolean {
  const cfg = getVapidConfig();
  if (!cfg.isConfigured) return false;
  webpush.setVapidDetails(cfg.subject, cfg.publicKey, cfg.privateKey);
  return true;
}

export function buildLocalizedLivePayload(
  channel: "dolly" | "room",
  lang: SupportedLang = "th"
) {
  const dict = DICTIONARIES[lang] ?? DICTIONARIES.en;
  if (channel === "dolly") {
    return {
      title: dict.pwa.liveToastDollyTitle,
      body: dict.pwa.liveToastDollyBody,
      url: `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`,
      tag: "vj-dolly-live-broadcast",
    };
  }
  return {
    title: dict.pwa.liveToastRoomTitle,
    body: dict.pwa.liveToastRoomBody,
    url: `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`,
    tag: "top1919-live-broadcast",
  };
}

export async function sendSinglePush(
  record: StoredFanSubscription,
  channel: "dolly" | "room"
): Promise<{ ok: boolean; expired?: boolean; error?: string }> {
  if (!initWebPush()) {
    return { ok: false, error: "VAPID keys are not configured on server" };
  }

  const payload = buildLocalizedLivePayload(channel, record.lang);
  try {
    await webpush.sendNotification(
      record.subscription,
      JSON.stringify(payload),
      { TTL: 900, urgency: "high" }
    );
    return { ok: true };
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: number }).statusCode)
        : 0;
    if (statusCode === 404 || statusCode === 410) {
      await removeFanSubscription(record.endpoint);
      return { ok: false, expired: true };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Push failed",
    };
  }
}

export async function broadcastLiveNotification(
  channel: "dolly" | "room"
): Promise<PushBroadcastResult> {
  if (!initWebPush()) {
    return { sent: 0, failed: 0, removedExpired: 0, configured: false };
  }

  const allSubs = await listFanSubscriptions();
  const targets = allSubs.filter((sub) =>
    channel === "dolly" ? sub.notifyDolly : sub.notifyRoom
  );

  let sent = 0;
  let failed = 0;
  let removedExpired = 0;

  await Promise.all(
    targets.map(async (sub) => {
      const res = await sendSinglePush(sub, channel);
      if (res.ok) sent += 1;
      else {
        failed += 1;
        if (res.expired) removedExpired += 1;
      }
    })
  );

  return { sent, failed, removedExpired, configured: true };
}

/**
 * Sends a targeted background push notification to a specific fan's subscribed phone(s)
 * when VJ Dolly sends a private reply or initiates a Video Call.
 */
export async function sendFanPersonalPush(options: {
  fanId: string;
  title: string;
  body: string;
  url: string;
  tag?: string;
}): Promise<{ sent: number; failed: number }> {
  if (!initWebPush() || !options.fanId) {
    return { sent: 0, failed: 0 };
  }

  const allSubs = await listFanSubscriptions();
  const targets = allSubs.filter((s) => s.fanId === options.fanId);
  if (targets.length === 0) return { sent: 0, failed: 0 };

  let sent = 0;
  let failed = 0;
  const payload = JSON.stringify({
    title: options.title,
    body: options.body,
    url: options.url,
    tag: options.tag ?? "vj-dolly-personal-alert",
  });

  await Promise.all(
    targets.map(async (rec) => {
      try {
        await webpush.sendNotification(rec.subscription, payload, {
          TTL: 600,
          urgency: "high",
        });
        sent += 1;
      } catch (err: unknown) {
        failed += 1;
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await removeFanSubscription(rec.endpoint);
        }
      }
    })
  );

  return { sent, failed };
}

/**
 * Sends a custom Web Push notification to a single device subscription (used for Admin live self-test).
 */
export async function sendCustomSinglePush(
  subscription: StoredFanSubscription["subscription"],
  payload: {
    title: string;
    body: string;
    url: string;
    tag?: string;
    actionTitle?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  if (!initWebPush()) {
    return { ok: false, error: "VAPID keys are not configured on server" };
  }

  try {
    await webpush.sendNotification(
      subscription,
      JSON.stringify({
        title: payload.title.slice(0, 120),
        body: payload.body.slice(0, 260),
        url: payload.url,
        tag: payload.tag ?? `vj-dolly-custom-${Date.now()}`,
        actionTitle: payload.actionTitle ?? "✨ เปิดดูเลย",
      }),
      { TTL: 900, urgency: "high" }
    );
    return { ok: true };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Push delivery failed",
    };
  }
}

/**
 * Broadcasts a custom announcement written by VJ Dolly in /admin to EVERY subscribed fan phone.
 */
export async function broadcastCustomNotification(options: {
  title: string;
  body: string;
  url: string;
}): Promise<PushBroadcastResult & { total: number }> {
  if (!initWebPush()) {
    return { sent: 0, failed: 0, removedExpired: 0, total: 0, configured: false };
  }

  const allSubs = await listFanSubscriptions();
  const payloadJson = JSON.stringify({
    title: options.title.trim().slice(0, 120) || "💕 ประกาศจาก VJ Dolly",
    body: options.body.trim().slice(0, 260),
    url: options.url.trim() || "https://vj-dolly.vercel.app",
    tag: `vj-dolly-announce-${Date.now()}`,
    actionTitle: "✨ เปิดอ่านเลย",
  });

  let sent = 0;
  let failed = 0;
  let removedExpired = 0;

  await Promise.all(
    allSubs.map(async (sub) => {
      try {
        await webpush.sendNotification(sub.subscription, payloadJson, {
          TTL: 3600,
          urgency: "high",
        });
        sent += 1;
      } catch (err: unknown) {
        failed += 1;
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await removeFanSubscription(sub.endpoint);
          removedExpired += 1;
        }
      }
    })
  );

  return {
    sent,
    failed,
    removedExpired,
    total: allSubs.length,
    configured: true,
  };
}
