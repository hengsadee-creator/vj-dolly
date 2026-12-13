import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import type { SupportedLang } from "@/i18n/types";

export type DevicePlatform =
  | "ios-safari"
  | "android-chrome"
  | "tiktok-inapp"
  | "desktop"
  | "other-mobile";

export interface AlertPreferences {
  notifyDolly: boolean;
  notifyRoom: boolean;
  notifyPreLive: boolean;
}

export const ALERT_PREFS_KEY = "vj_dolly_alert_prefs_v1";
export const ALERT_PREFS_EVENT = "vj-dolly-alert-prefs-change";

export const DEFAULT_ALERT_PREFS: AlertPreferences = {
  notifyDolly: true,
  notifyRoom: true,
  notifyPreLive: true,
};

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function detectDevicePlatform(): DevicePlatform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  const isInAppTikTok =
    /BytedanceWebview|TikTok|musical_ly|Line\/|FBAN|FBAV|Instagram/i.test(ua);
  if (isInAppTikTok) return "tiktok-inapp";

  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios-safari";

  const isAndroid = /Android/i.test(ua);
  if (isAndroid) return "android-chrome";

  const isMobile = /Mobi|Mobile/i.test(ua);
  if (isMobile) return "other-mobile";

  return "desktop";
}

export function isStandalonePwa(): boolean {
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: fullscreen)").matches ||
    nav.standalone === true
  );
}

export async function registerPwaServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    const swUrl = withBasePath("/sw.js");
    const scope = withBasePath("/") || "/";
    const registration = await navigator.serviceWorker.register(swUrl, {
      scope: scope.endsWith("/") ? scope : `${scope}/`,
    });
    return registration;
  } catch (err) {
    console.warn("[pwa.ts] Service Worker registration skipped:", err);
    return null;
  }
}

export function isNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replaceAll("-", "+")
    .replaceAll("_", "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export interface BackgroundPushResult {
  permission: NotificationPermission | "unsupported";
  subscribedToServer: boolean;
  subscription?: PushSubscriptionJSON;
  reason?: string;
}

/**
 * Requests OS notification permission and subscribes the phone's Service Worker
 * to real VAPID Background Web Push (so alerts arrive even when browser/app is closed).
 */
export async function subscribeToBackgroundWebPush(options: {
  lang: SupportedLang;
  prefs: AlertPreferences;
  fanId?: string;
  userEmail?: string;
  userName?: string;
}): Promise<BackgroundPushResult> {
  if (!isNotificationSupported()) {
    return {
      permission: "unsupported",
      subscribedToServer: false,
      reason: "Notifications not supported on this browser",
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return { permission, subscribedToServer: false };
  }

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

  // Resolve VAPID Public Key from build env or backend endpoint
  let vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? "";
  if (!vapidPublicKey && (!isStaticExport || apiBase)) {
    try {
      const keyRes = await fetch(`${apiBase}/api/push/subscribe`, {
        cache: "no-store",
      });
      if (keyRes.ok) {
        const keyData = (await keyRes.json()) as { publicKey?: string | null };
        vapidPublicKey = keyData.publicKey ?? "";
      }
    } catch {
      // No push backend reachable on static host
    }
  }

  if (!vapidPublicKey || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return {
      permission,
      subscribedToServer: false,
      reason: "vapid_not_configured",
    };
  }

  try {
    // CRITICAL: register SW first, then ALWAYS await navigator.serviceWorker.ready
    // so the worker is guaranteed active before calling pushManager.subscribe()!
    await registerPwaServiceWorker();
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }

    const subJson = sub.toJSON();

    if (!isStaticExport || apiBase) {
      const saveRes = await fetch(`${apiBase}/api/push/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: subJson,
          fanId: options.fanId,
          lang: options.lang,
          notifyDolly: options.prefs.notifyDolly,
          notifyRoom: options.prefs.notifyRoom,
          notifyPreLive: options.prefs.notifyPreLive,
          userEmail: options.userEmail,
          userName: options.userName,
        }),
      });
      if (saveRes.ok) {
        return {
          permission,
          subscribedToServer: true,
          subscription: subJson,
        };
      }
    }

    return {
      permission,
      subscribedToServer: false,
      subscription: subJson,
      reason: "server_unavailable",
    };
  } catch (err) {
    console.warn("[pwa.ts] Background push subscription error:", err);
    return {
      permission,
      subscribedToServer: false,
      reason: "subscribe_failed",
    };
  }
}

export async function syncPushPreferencesToServer(options: {
  lang: SupportedLang;
  prefs: AlertPreferences;
  userEmail?: string;
  userName?: string;
}): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
  if (isStaticExport && !apiBase) return;

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) return;
    await fetch(`${apiBase}/api/push/subscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        lang: options.lang,
        notifyDolly: options.prefs.notifyDolly,
        notifyRoom: options.prefs.notifyRoom,
        notifyPreLive: options.prefs.notifyPreLive,
        userEmail: options.userEmail,
        userName: options.userName,
      }),
    });
  } catch {
    // Silent background sync
  }
}

export async function sendServerTestPush(
  channel: "dolly" | "room",
  lang: SupportedLang
): Promise<boolean> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return false;
  }
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
  if (isStaticExport && !apiBase) return false;

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) return false;
    const res = await fetch(`${apiBase}/api/push/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        channel,
        lang,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendCustomServerTestPush(options: {
  title: string;
  body: string;
  url: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return { ok: false, error: "เบราว์เซอร์นี้ไม่รองรับ Service Worker Push" };
  }
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  try {
    await registerPwaServiceWorker();
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (!sub) {
      return {
        ok: false,
        error: "ยังไม่ได้ลงทะเบียนรับแจ้งเตือนบนเครื่องนี้ กรุณากดเปิดรับแจ้งเตือนก่อน",
      };
    }
    const res = await fetch(`${apiBase}/api/push/test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        title: options.title,
        body: options.body,
        url: options.url,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return { ok: Boolean(res.ok && data.ok), error: data.error };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "ส่งแจ้งเตือนทดสอบไม่สำเร็จ",
    };
  }
}

export async function sendDeviceLiveNotification(options: {
  title: string;
  body: string;
  url: string;
  tag?: string;
}): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== "granted") {
    return false;
  }

  const iconUrl = withBasePath("/icons/icon-192.png");
  const badgeUrl = withBasePath("/icons/icon-badge-96.png");

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && "showNotification" in reg) {
        await reg.showNotification(options.title, {
          body: options.body,
          icon: iconUrl,
          badge: badgeUrl,
          tag: options.tag ?? "vj-dolly-live-alert",
          data: { url: options.url },
        });
        return true;
      }
    }

    const notif = new Notification(options.title, {
      body: options.body,
      icon: iconUrl,
      tag: options.tag ?? "vj-dolly-live-alert",
    });
    notif.onclick = () => {
      window.open(options.url, "_blank", "noopener,noreferrer");
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

/**
 * Generates and downloads a universal .ics calendar file with a daily recurring
 * reminder for VJ Dolly's 04:00 - 08:00 AM ICT (UTC+7) live session.
 */
export function downloadDailyLiveCalendarIcs(): void {
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = String(now.getUTCMonth() + 1).padStart(2, "0");
  const utcDay = String(now.getUTCDate()).padStart(2, "0");

  const dtStart = `${utcYear}${utcMonth}${utcDay}T210000Z`;
  const dtStamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const dollyLiveUrl = `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`;
  const roomUrl = `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`;

  const icsLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VJ Dolly Official Portal//Daily Live Reminder//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:vj-dolly-daily-live-${PROFILE_CONFIG.tiktokUsername}@dollyportal`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    "DURATION:PT4H",
    "RRULE:FREQ=DAILY",
    "SUMMARY:🔴 VJ Dolly LIVE (04:00 - 08:00 AM TH) 💕",
    `DESCRIPTION:VJ Dolly (@${PROFILE_CONFIG.tiktokUsername}) & Room ${PROFILE_CONFIG.agencyDisplayName} daily Dance VJ TikTok LIVE!\\n\\nJoin Dolly LIVE: ${dollyLiveUrl}\\nRoom Channel: ${roomUrl}`,
    `URL:${dollyLiveUrl}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT15M",
    "ACTION:DISPLAY",
    "DESCRIPTION:VJ Dolly LIVE starts in 15 minutes! 💕",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([icsLines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "vj-dolly-daily-live.ics";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
