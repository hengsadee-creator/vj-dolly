"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  BellRing,
  CalendarPlus,
  Check,
  CheckCircle2,
  Download,
  Radio,
  Share,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import {
  ALERT_PREFS_EVENT,
  ALERT_PREFS_KEY,
  DEFAULT_ALERT_PREFS,
  downloadDailyLiveCalendarIcs,
  isNotificationSupported,
  sendDeviceLiveNotification,
  sendServerTestPush,
  subscribeToBackgroundWebPush,
  syncPushPreferencesToServer,
  type AlertPreferences,
} from "@/lib/pwa";
import { usePortal } from "./PortalShell";

function subscribeAlertPrefs(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(ALERT_PREFS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ALERT_PREFS_EVENT, callback);
  };
}

function getAlertPrefsSnapshot(): string {
  try {
    return (
      window.localStorage.getItem(ALERT_PREFS_KEY) ??
      JSON.stringify(DEFAULT_ALERT_PREFS)
    );
  } catch {
    return JSON.stringify(DEFAULT_ALERT_PREFS);
  }
}

function getServerAlertPrefsSnapshot(): string {
  return JSON.stringify(DEFAULT_ALERT_PREFS);
}

export function PwaInstallAlertHub() {
  const { lang, dict, onboarding } = useLanguage();
  const ui = getPortalUiCopy(lang);
  const { user, effectiveFanId } = useAuth();
  const {
    platform,
    isStandalone,
    deferredPrompt,
    liveStatus,
    appDownloads,
    recordAppDownload,
    triggerNativeInstall,
    showLiveToast,
  } = usePortal();

  const [showGuideModal, setShowGuideModal] = useState(false);
  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | "unsupported"
  >(() => {
    if (!isNotificationSupported()) return "unsupported";
    return Notification.permission;
  });
  const [serverPushActive, setServerPushActive] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const rawPrefs = useSyncExternalStore(
    subscribeAlertPrefs,
    getAlertPrefsSnapshot,
    getServerAlertPrefsSnapshot
  );

  const prefs: AlertPreferences = (() => {
    try {
      const parsed = JSON.parse(rawPrefs) as Partial<AlertPreferences>;
      return { ...DEFAULT_ALERT_PREFS, ...parsed };
    } catch {
      return DEFAULT_ALERT_PREFS;
    }
  })();

  const updatePref = (key: keyof AlertPreferences) => {
    const next: AlertPreferences = { ...prefs, [key]: !prefs[key] };
    try {
      window.localStorage.setItem(ALERT_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(ALERT_PREFS_EVENT));
    void syncPushPreferencesToServer({
      lang,
      prefs: next,
      userEmail: user?.email,
      userName: user?.name,
    });
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      const accepted = await triggerNativeInstall();
      if (accepted) return;
    }
    recordAppDownload();
    setShowGuideModal(true);
  };

  const handleEnableNotifications = async () => {
    if (!isNotificationSupported()) {
      setNotifPermission("unsupported");
      if (platform === "ios-safari" && !isStandalone) {
        setShowGuideModal(true);
      }
      return;
    }

    const res = await subscribeToBackgroundWebPush({
      lang,
      prefs,
      fanId: effectiveFanId,
      userEmail: user?.email,
      userName: user?.name,
    });

    setNotifPermission(res.permission);
    if (res.permission === "granted") {
      setServerPushActive(res.subscribedToServer);
      const serverPingSent = res.subscribedToServer
        ? await sendServerTestPush("dolly", lang)
        : false;
      if (!serverPingSent) {
        await sendDeviceLiveNotification({
          title: dict.pwa.liveToastDollyTitle,
          body: dict.pwa.alertsCardDesc,
          url: `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`,
          tag: "vj-dolly-welcome-alert",
        });
      }
      setStatusFeedback(
        res.subscribedToServer
          ? onboarding.bgPushActiveBadge
          : onboarding.bgPushServerPending
      );
      window.setTimeout(() => setStatusFeedback(null), 5000);
    }
  };

  const handleTestAlert = async (channel: "dolly" | "room") => {
    const isDolly = channel === "dolly";
    const title = isDolly
      ? dict.pwa.liveToastDollyTitle
      : dict.pwa.liveToastRoomTitle;
    const body = isDolly
      ? dict.pwa.liveToastDollyBody
      : dict.pwa.liveToastRoomBody;
    const url = isDolly
      ? `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`
      : `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`;

    showLiveToast({ title, body, url });

    // Try genuine server-side VAPID background push first; fallback to local Service Worker notification
    const pushedViaServer = await sendServerTestPush(channel, lang);
    if (!pushedViaServer && isNotificationSupported()) {
      if (Notification.permission === "default") {
        const res = await subscribeToBackgroundWebPush({
          lang,
          prefs,
          userEmail: user?.email,
          userName: user?.name,
        });
        setNotifPermission(res.permission);
        if (res.permission === "granted") {
          await sendDeviceLiveNotification({
            title,
            body,
            url,
            tag: `vj-dolly-test-${channel}`,
          });
        }
      } else if (Notification.permission === "granted") {
        await sendDeviceLiveNotification({
          title,
          body,
          url,
          tag: `vj-dolly-test-${channel}`,
        });
      }
    }

    setStatusFeedback(dict.pwa.testSentToast);
    window.setTimeout(() => setStatusFeedback(null), 3000);
  };

  return (
    <section
      id="alerts"
      className="mx-auto mt-14 w-full max-w-6xl px-4 sm:mt-20 sm:px-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.55 }}
        className="mb-8 flex flex-col gap-2 sm:mb-10 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ff4d94] uppercase">
            {dict.pwa.eyebrow}
          </p>
          <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#fff5f9] sm:text-4xl">
            {dict.pwa.title}
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#b6a3ae]">
          {dict.pwa.subtitle}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* CARD 1: INSTALLABLE CROSS-PLATFORM WEB APP */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="glass-dolly relative flex flex-col justify-between overflow-hidden rounded-[32px] p-5 sm:p-7 lg:col-span-5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 h-48 w-48 rounded-full opacity-30 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(255, 77, 148, 0.72) 0%, transparent 72%)",
            }}
          />

          <div className="relative">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[18px] border-2 border-[#ffb6d9]/45 shadow-[0_12px_30px_-8px_rgba(255,46,136,0.6)]">
                <Image
                  src={withBasePath("/icons/icon-192.png")}
                  alt="VJ Dolly App Icon"
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#ff4d94]/35 bg-[#ff4d94]/16 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffd6e9]">
                    <Smartphone className="h-3 w-3 text-[#ff4d94]" />
                    PWA App
                  </span>
                  <span
                    id="app-downloads-counter-badge"
                    className="tabular-nums inline-flex items-center gap-1 rounded-full border border-[#ffb6d9]/25 bg-[#15111e] px-2.5 py-0.5 text-[10px] font-bold text-[#ffd6e9]"
                  >
                    <Download className="h-2.5 w-2.5 text-[#ff4d94]" />
                    {appDownloads.toLocaleString()}+ Downloads
                  </span>
                  {isStandalone && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      {dict.pwa.installedBadge}
                    </span>
                  )}
                </div>
                <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-xl font-bold text-[#fff5f9]">
                  {dict.pwa.installCardTitle}
                </h3>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#c6b2bd]">
              {dict.pwa.installCardDesc}
            </p>

            {platform === "tiktok-inapp" && (
              <div className="mt-4 rounded-2xl border border-[#ff4d94]/40 bg-[#ff4d94]/14 px-4 py-3 text-xs leading-relaxed text-[#ffd6e9]">
                {dict.pwa.tiktokInAppHint}
              </div>
            )}
          </div>

          <div className="relative mt-6 flex flex-col gap-3">
            {isStandalone ? (
              <div className="flex items-center justify-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-5 py-3 text-sm font-semibold text-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                <span>{dict.pwa.installedBadge}</span>
              </div>
            ) : (
              <button
                id="pwa-install-main-btn"
                type="button"
                onClick={handleInstallClick}
                className="btn-dolly-primary flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold tracking-wide"
              >
                <Download className="h-4 w-4" />
                <span>
                  {deferredPrompt
                    ? dict.pwa.installButtonNow
                    : dict.pwa.installButtonGuide}
                </span>
              </button>
            )}

            <p className="text-center text-[11px] text-[#9b8693]">
              {dict.pwa.supportedDevicesNote}
            </p>
          </div>
        </motion.div>

        {/* CARD 2: BACKGROUND WEB PUSH LIVE NOTIFICATION CENTER */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="glass-dolly relative overflow-hidden rounded-[32px] p-5 sm:p-7 lg:col-span-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#ff4d94]/40 bg-[#ff4d94]/18 text-[#ffb6d9]">
                <BellRing className="h-5 w-5 text-[#ff4d94]" />
              </div>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fff5f9]">
                  {onboarding.bgPushTitle}
                </h3>
                <p className="mt-0.5 text-xs text-[#b6a3ae]">
                  {onboarding.bgPushDesc}
                </p>
              </div>
            </div>

            {notifPermission === "granted" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Check className="h-3.5 w-3.5" />
                {serverPushActive
                  ? onboarding.bgPushActiveBadge
                  : dict.pwa.alertsEnabledBadge}
              </span>
            ) : (
              <button
                id="pwa-enable-notifications-btn"
                type="button"
                onClick={handleEnableNotifications}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/60 bg-[#ff4d94]/22 px-4 py-2 text-xs font-semibold text-[#fff5f9] transition-all hover:bg-[#ff4d94] hover:text-white"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>{onboarding.bgPushEnableBtn}</span>
              </button>
            )}
          </div>

          {/* 1-Tap Official Telegram LIVE Alert Bot (Works 100% on iOS, Android & Desktop) */}
          <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#2AABEE]/40 bg-[#2AABEE]/12 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#fff5f9]">
                ✈️ {ui.telegramTitle} (@Family_Dolly_bot)
              </p>
              <p className="mt-0.5 text-xs text-[#bae6fd]">
                {ui.telegramDesc}
              </p>
            </div>
            <a
              href={`https://t.me/Family_Dolly_bot?start=fan_${encodeURIComponent(
                effectiveFanId
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#2AABEE] px-4 py-2 text-xs font-extrabold text-white shadow-[0_8px_22px_-6px_rgba(42,171,238,0.85)] transition-transform hover:scale-[1.02]"
            >
              <span>{ui.telegramCta}</span>
            </a>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={liveStatus.dolly.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                liveStatus.dolly.isLive
                  ? "border-[#ff4d94] bg-[#ff2e88]/25 text-[#fff5f9]"
                  : "border-[#ffb6d9]/14 bg-[#120f18]/80 text-[#cbb7c3] hover:border-[#ffb6d9]/35"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  liveStatus.dolly.isLive
                    ? "animate-ping bg-[#ff4d94]"
                    : "bg-[#7f6d78]"
                }`}
              />
              <span>@{PROFILE_CONFIG.tiktokUsername}</span>
              <span className="text-[10px] uppercase opacity-80">
                {liveStatus.dolly.isLive ? "LIVE" : "Standby"}
              </span>
            </a>

            <a
              href={liveStatus.room.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                liveStatus.room.isLive
                  ? "border-[#ff4d94] bg-[#ff2e88]/25 text-[#fff5f9]"
                  : "border-[#ffb6d9]/14 bg-[#120f18]/80 text-[#cbb7c3] hover:border-[#ffb6d9]/35"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  liveStatus.room.isLive
                    ? "animate-ping bg-[#ff4d94]"
                    : "bg-[#7f6d78]"
                }`}
              />
              <span>{PROFILE_CONFIG.agencyDisplayName}</span>
              <span className="text-[10px] uppercase opacity-80">
                {liveStatus.room.isLive ? "LIVE" : "Standby"}
              </span>
            </a>
          </div>

          {platform === "ios-safari" && !isStandalone && (
            <p className="mt-3 rounded-2xl border border-[#ffb6d9]/16 bg-[#14101c]/80 px-3.5 py-2.5 text-xs text-[#ffd6e9]">
              💡 {dict.pwa.alertsIosInstallFirst}
            </p>
          )}
          {notifPermission === "denied" && (
            <p className="mt-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              {dict.pwa.alertsBlockedNote}
            </p>
          )}

          <div className="mt-4 space-y-2.5">
            {(
              [
                {
                  key: "notifyDolly" as const,
                  title: dict.pwa.toggleDollyTitle,
                  desc: dict.pwa.toggleDollyDesc,
                },
                {
                  key: "notifyRoom" as const,
                  title: dict.pwa.toggleRoomTitle,
                  desc: dict.pwa.toggleRoomDesc,
                },
                {
                  key: "notifyPreLive" as const,
                  title: dict.pwa.togglePreLiveTitle,
                  desc: dict.pwa.togglePreLiveDesc,
                },
              ] as const
            ).map((item) => {
              const checked = prefs[item.key];
              return (
                <button
                  key={item.key}
                  id={`alert-toggle-${item.key}`}
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  onClick={() => updatePref(item.key)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#ffb6d9]/12 bg-[#120f18]/75 px-4 py-3 text-left transition-colors hover:border-[#ff4d94]/35"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#fff5f9]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#a994a0]">{item.desc}</p>
                  </div>

                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      checked ? "bg-[#ff4d94]" : "bg-[#2c2435]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                        checked ? "translate-x-5.5" : "translate-x-1"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                id="test-dolly-live-alert-btn"
                type="button"
                onClick={() => void handleTestAlert("dolly")}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#ff4d94]/35 bg-[#ff4d94]/12 px-4 py-2.5 text-xs font-semibold text-[#ffd6e9] transition-all hover:border-[#ff4d94] hover:bg-[#ff4d94]/22 hover:text-white"
              >
                <Radio className="h-3.5 w-3.5 text-[#ff4d94]" />
                <span>{dict.pwa.testDollyBtn}</span>
              </button>

              <button
                id="test-room-live-alert-btn"
                type="button"
                onClick={() => void handleTestAlert("room")}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#ffb6d9]/20 bg-[#15111d]/85 px-4 py-2.5 text-xs font-semibold text-[#e6d2dd] transition-all hover:border-[#ff4d94]/50 hover:bg-[#ff4d94]/14 hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#ffb6d9]" />
                <span>{dict.pwa.testRoomBtn}</span>
              </button>
            </div>

            <button
              id="add-daily-calendar-btn"
              type="button"
              onClick={downloadDailyLiveCalendarIcs}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#ffb6d9]/18 bg-[#14101c]/90 px-4 py-3 text-xs font-semibold text-[#fff5f9] transition-all hover:border-[#ff4d94]/50 hover:bg-[#ff4d94]/12"
            >
              <CalendarPlus className="h-4 w-4 text-[#ff4d94]" />
              <span>{dict.pwa.calendarBtn}</span>
            </button>

            <p className="text-center text-[11px] text-[#8f7b87]">
              {statusFeedback ?? dict.pwa.calendarHint}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Cross-Platform Install Guide Modal */}
      <AnimatePresence>
        {showGuideModal && (
          <motion.div
            id="pwa-install-guide-modal"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowGuideModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#07060a]/88 p-4 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-dolly relative w-full max-w-md rounded-[30px] p-6"
            >
              <button
                type="button"
                aria-label="Close install guide"
                onClick={() => setShowGuideModal(false)}
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#ffb6d9]/20 bg-[#17121e]/80 text-[#fff5f9] hover:border-[#ff4d94]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3.5">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[#ffb6d9]/40">
                  <Image
                    src={withBasePath("/icons/icon-192.png")}
                    alt="VJ Dolly App"
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9]">
                    {dict.pwa.guideModalTitle}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#b6a3ae]">
                    {dict.pwa.guideModalSubtitle}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-[#ffb6d9]/16 bg-[#13101a]/85 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#ffb6d9] uppercase">
                  <Share className="h-3.5 w-3.5 text-[#ff4d94]" />
                  iPhone / iPad (Safari)
                </p>
                <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#e2d0da]">
                  <li>{dict.pwa.iosStep1}</li>
                  <li>{dict.pwa.iosStep2}</li>
                  <li>{dict.pwa.iosStep3}</li>
                </ul>
              </div>

              <div className="mt-3 rounded-2xl border border-[#ffb6d9]/16 bg-[#13101a]/85 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#ffb6d9] uppercase">
                  <Smartphone className="h-3.5 w-3.5 text-[#ff4d94]" />
                  Android (Chrome / Samsung / Xiaomi / OPPO)
                </p>
                <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#e2d0da]">
                  <li>{dict.pwa.androidStep1}</li>
                  <li>{dict.pwa.androidStep2}</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="btn-dolly-primary mt-5 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
              >
                <span>{dict.pwa.gotItButton}</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
