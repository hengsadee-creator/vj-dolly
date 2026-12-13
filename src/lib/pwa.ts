import { PROFILE_CONFIG, withBasePath } from "@/config/profile";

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
 * Works natively on every iPhone (Apple Calendar) and Android (Google Calendar),
 * even when the browser or app is completely closed.
 */
export function downloadDailyLiveCalendarIcs(): void {
  const now = new Date();
  // Next occurrence at 04:00 AM ICT (= 21:00 UTC previous day)
  const utcYear = now.getUTCFullYear();
  const utcMonth = String(now.getUTCMonth() + 1).padStart(2, "0");
  const utcDay = String(now.getUTCDate()).padStart(2, "0");

  // 04:00 ICT = 21:00 UTC (same UTC date yields 04:00 ICT next morning), 4 hours duration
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
