"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Radio, ShieldAlert, X } from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useInAppBrowserDetector } from "@/hooks/useInAppBrowserDetector";
import { getInAppBrowserCopy } from "@/i18n/inAppBrowserCopy";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  ALERT_PREFS_KEY,
  DEFAULT_ALERT_PREFS,
  detectDevicePlatform,
  isStandalonePwa,
  registerPwaServiceWorker,
  sendDeviceLiveNotification,
  type AlertPreferences,
  type BeforeInstallPromptEvent,
  type DevicePlatform,
} from "@/lib/pwa";
import type { LiveStatusResponse } from "@/lib/tiktok-live";
import { AmbientBackdrop } from "./AmbientBackdrop";
import { DollyMusicPlayer } from "./DollyMusicPlayer";
import { FirstVisitGate } from "./FirstVisitGate";
import { FloatingHeader } from "./FloatingHeader";
import { Footer } from "./Footer";
import { InAppBrowserOverlay } from "./InAppBrowserOverlay";
import { MobileAppTabBar } from "./MobileAppTabBar";

interface LiveToastState {
  title: string;
  body: string;
  url: string;
}

interface PortalContextValue {
  liveStatus: LiveStatusResponse;
  platform: DevicePlatform;
  isStandalone: boolean;
  deferredPrompt: BeforeInstallPromptEvent | null;
  appDownloads: number;
  recordAppDownload: () => void;
  triggerNativeInstall: () => Promise<boolean>;
  openSettings: (step?: 1 | 2 | 3) => void;
  showLiveToast: (payload: LiveToastState) => void;
}

const DEFAULT_LIVE_STATUS: LiveStatusResponse = {
  isLive: false,
  activeChannel: "none",
  dolly: {
    username: PROFILE_CONFIG.tiktokUsername,
    isLive: false,
    liveUrl: `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`,
  },
  room: {
    username: PROFILE_CONFIG.agencyTiktokUsername,
    isLive: false,
    liveUrl: `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`,
  },
  callAvailability: "online",
  checkedAt: "",
  source: "fallback",
  cacheTtlSeconds: 30,
};

const PortalContext = createContext<PortalContextValue | null>(null);

function readAlertPrefs(): AlertPreferences {
  try {
    const raw = window.localStorage.getItem(ALERT_PREFS_KEY);
    if (!raw) return DEFAULT_ALERT_PREFS;
    return {
      ...DEFAULT_ALERT_PREFS,
      ...(JSON.parse(raw) as Partial<AlertPreferences>),
    };
  } catch {
    return DEFAULT_ALERT_PREFS;
  }
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const normalizedPath = pathname?.replace(/\/$/, "") || "/";
  const isVjAppRoute =
    normalizedPath === "/vj-app" || normalizedPath.startsWith("/vj-app/");
  const isChatRoute =
    normalizedPath === "/call" ||
    normalizedPath.endsWith("/call") ||
    normalizedPath === "/chat" ||
    normalizedPath.endsWith("/chat") ||
    isVjAppRoute;
  const isAdminRoute =
    normalizedPath === "/admin" || normalizedPath.endsWith("/admin");
  const hideBottomChrome = isChatRoute || isAdminRoute || isVjAppRoute;
  const { lang, dict } = useLanguage();
  const inApp = useInAppBrowserDetector("/call");
  const inAppCopy = getInAppBrowserCopy(lang);
  const [inAppOverlayOpen, setInAppOverlayOpen] = useState(false);
  const [inAppBannerDismissed, setInAppBannerDismissed] = useState(false);

  const [liveStatus, setLiveStatus] =
    useState<LiveStatusResponse>(DEFAULT_LIVE_STATUS);
  const [platform] = useState<DevicePlatform>(() => detectDevicePlatform());
  const [isStandalone, setIsStandalone] = useState<boolean>(() =>
    isStandalonePwa()
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [liveToast, setLiveToast] = useState<LiveToastState | null>(null);
  const [settingsModal, setSettingsModal] = useState<{
    open: boolean;
    step: 1 | 2 | 3;
  }>({ open: false, step: 3 });
  const [appDownloads, setAppDownloads] = useState<number>(() => {
    if (typeof window === "undefined") return 1248;
    try {
      const cached = Number(
        window.localStorage.getItem("vj_dolly_downloads_cache")
      );
      if (Number.isFinite(cached) && cached > 1248) return cached;
    } catch {
      // Ignore
    }
    return 1248;
  });

  const prevLiveRef = useRef({ dolly: false, room: false });

  // Intercept any click on "Video Call" (/call) across the entire portal when inside an In-App Browser
  useEffect(() => {
    const handleGlobalCallLinkClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href") ?? "";
      const isCallLink =
        rawHref === "/call" ||
        rawHref === "/call/" ||
        rawHref.startsWith("/call?") ||
        rawHref === "/chat" ||
        rawHref === "/chat/";
      if (!isCallLink) return;

      const fresh = inApp.recheck();
      if (!fresh.isInAppBrowser) return;

      event.preventDefault();
      event.stopPropagation();

      if (fresh.isAndroid) {
        inApp.openInAndroidChrome("/call");
      }
      setInAppOverlayOpen(true);
    };

    document.addEventListener("click", handleGlobalCallLinkClick, true);
    return () => {
      document.removeEventListener("click", handleGlobalCallLinkClick, true);
    };
  }, [inApp]);

  const recordAppDownload = useCallback(() => {
    setAppDownloads((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem("vj_dolly_downloads_cache", String(next));
      } catch {
        // Ignore
      }
      return next;
    });
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    if (!isStaticExport || apiBase) {
      void fetch(`${apiBase}/api/stats/downloads`, { method: "POST" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { downloads?: number } | null) => {
          if (d?.downloads) setAppDownloads(d.downloads);
        })
        .catch(() => {});
    }
  }, []);

  // Load real app downloads count from server when backend is active
  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    if (isStaticExport && !apiBase) return;

    void fetch(`${apiBase}/api/stats/downloads`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { downloads?: number } | null) => {
        if (d?.downloads) setAppDownloads(d.downloads);
      })
      .catch(() => {});
  }, []);

  // Register Service Worker + listen for native PWA install prompt
  useEffect(() => {
    void registerPwaServiceWorker();

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      recordAppDownload();
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [recordAppDownload]);

  // Poll real-time TikTok LIVE status every 30s when backend API is active
  useEffect(() => {
    const customApiUrl = process.env.NEXT_PUBLIC_LIVE_API_URL?.trim();
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    const endpoint =
      customApiUrl ||
      (apiBase ? `${apiBase}/api/live-status` : null) ||
      (isStaticExport ? null : "/api/live-status");

    if (!endpoint) return;

    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(endpoint, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as LiveStatusResponse;
        if (!active) return;

        const prefs = readAlertPrefs();

        if (data.dolly.isLive && !prevLiveRef.current.dolly && prefs.notifyDolly) {
          const toast = {
            title: dict.pwa.liveToastDollyTitle,
            body: dict.pwa.liveToastDollyBody,
            url: data.dolly.liveUrl,
          };
          setLiveToast(toast);
          void sendDeviceLiveNotification({ ...toast, tag: "vj-dolly-live-now" });
        } else if (
          data.room.isLive &&
          !prevLiveRef.current.room &&
          prefs.notifyRoom
        ) {
          const toast = {
            title: dict.pwa.liveToastRoomTitle,
            body: dict.pwa.liveToastRoomBody,
            url: data.room.liveUrl,
          };
          setLiveToast(toast);
          void sendDeviceLiveNotification({ ...toast, tag: "top1919-live-now" });
        }

        prevLiveRef.current = {
          dolly: data.dolly.isLive,
          room: data.room.isLive,
        };
        setLiveStatus(data);
      } catch {
        // Silent retry next cycle
      }
    };

    void poll();
    const intervalId = window.setInterval(poll, 30_000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [
    dict.pwa.liveToastDollyBody,
    dict.pwa.liveToastDollyTitle,
    dict.pwa.liveToastRoomBody,
    dict.pwa.liveToastRoomTitle,
  ]);

  const triggerNativeInstall = useCallback(async () => {
    if (!deferredPrompt) return false;
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
        setIsStandalone(true);
        return true;
      }
    } catch {
      // Fallback to manual guide
    }
    return false;
  }, [deferredPrompt]);

  const openSettings = useCallback((step: 1 | 2 | 3 = 3) => {
    setSettingsModal({ open: true, step });
  }, []);

  const showLiveToast = useCallback((payload: LiveToastState) => {
    setLiveToast(payload);
  }, []);

  const value = useMemo<PortalContextValue>(
    () => ({
      liveStatus,
      platform,
      isStandalone,
      deferredPrompt,
      appDownloads,
      recordAppDownload,
      triggerNativeInstall,
      openSettings,
      showLiveToast,
    }),
    [
      liveStatus,
      platform,
      isStandalone,
      deferredPrompt,
      appDownloads,
      recordAppDownload,
      triggerNativeInstall,
      openSettings,
      showLiveToast,
    ]
  );

  return (
    <PortalContext.Provider value={value}>
      <div className="relative min-h-dvh">
        <AmbientBackdrop />
        {!isVjAppRoute && !isChatRoute && (
          <FirstVisitGate
            key={settingsModal.open ? `open-${settingsModal.step}` : "auto"}
            externalOpen={settingsModal.open}
            initialStep={settingsModal.step}
            onCloseExternal={() =>
              setSettingsModal((prev) => ({ ...prev, open: false }))
            }
            platform={platform}
            isStandalone={isStandalone}
            deferredPrompt={deferredPrompt}
            onTriggerNativeInstall={triggerNativeInstall}
          />
        )}
        <InAppBrowserOverlay
          open={inAppOverlayOpen && !isChatRoute}
          info={inApp}
          targetPath="/call"
          allowDismiss
          onClose={() => setInAppOverlayOpen(false)}
        />
        {!isChatRoute && (
          <FloatingHeader
            isLive={liveStatus.isLive}
            onOpenSettings={openSettings}
          />
        )}

        {/* Non-Intrusive Top Notice when browsing Portal inside TikTok/IG/LINE/FB/Telegram WebView */}
        {!isChatRoute &&
          inApp.isInAppBrowser &&
          !inAppBannerDismissed &&
          !inAppOverlayOpen && (
            <div
              id="in-app-browser-top-banner"
              className="fixed inset-x-3 z-30 flex justify-center sm:px-6"
              style={{ top: "calc(env(safe-area-inset-top, 0px) + 4.25rem)" }}
            >
              <div className="flex w-full max-w-3xl items-center justify-between gap-2.5 rounded-full border border-[#e85d8a]/45 bg-[#14101a]/96 px-3.5 py-2 text-xs text-[#f7dce6] shadow-xl backdrop-blur-xl">
                <span className="flex min-w-0 items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#e85d8a]" />
                  <span className="truncate font-medium">
                    {inAppCopy.bannerText}
                  </span>
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {inApp.isAndroid ? (
                    <a
                      href={inApp.chromeIntentUrl}
                      className="rounded-full bg-[#e85d8a] px-3 py-1 text-[11px] font-bold text-white"
                    >
                      {inAppCopy.openInChromeBtn}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setInAppOverlayOpen(true)}
                      className="rounded-full bg-[#e85d8a] px-3 py-1 text-[11px] font-bold text-white"
                    >
                      {inAppCopy.bannerCta}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Dismiss banner"
                    onClick={() => setInAppBannerDismissed(true)}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#cbb6c2] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* Sticky Glowing 1-Tap LIVE Takeover Bar (visible on portal pages when Dolly or TOP-1919 is LIVE) */}
        <AnimatePresence>
          {!isChatRoute && liveStatus.isLive && (
            <motion.div
              id="global-live-takeover-bar"
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              className="fixed inset-x-3 z-30 flex justify-center sm:px-6"
              style={{ top: "calc(env(safe-area-inset-top, 0px) + 4.25rem)" }}
            >
              <a
                href={
                  liveStatus.activeChannel === "room"
                    ? liveStatus.room.liveUrl
                    : liveStatus.dolly.liveUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="btn-dolly-primary flex w-full max-w-3xl items-center justify-between gap-3 rounded-full px-4 py-2.5 text-xs font-bold shadow-[0_14px_38px_-8px_rgba(232,93,138,0.75)] sm:px-5 sm:text-sm"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
                  </span>
                  <span className="truncate">
                    {liveStatus.activeChannel === "room"
                      ? dict.hero.liveNowRoomBadge
                      : dict.hero.liveNowBadge}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold tracking-wide text-white">
                  <span>{dict.pwa.openLiveNow}</span>
                  <ExternalLink className="h-3 w-3" />
                </span>
              </a>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Real-Time LIVE Notification Toast (Click anywhere on toast -> straight to TikTok LIVE!) */}
        <AnimatePresence>
          {liveToast && (
            <motion.div
              id="live-alert-toast"
              initial={{ opacity: 0, y: -24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -18, scale: 0.96 }}
              className="fixed inset-x-3 z-50 mx-auto max-w-md sm:inset-x-auto sm:right-6"
              style={{ top: "calc(env(safe-area-inset-top, 0px) + 4.75rem)" }}
            >
              <div className="glass-dolly relative flex items-start gap-3.5 rounded-[24px] border-[#e85d8a]/50 p-4 shadow-2xl">
                <a
                  href={liveToast.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-0 flex-1 items-start gap-3.5"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e85d8a] text-white">
                    <Radio className="h-5 w-5 animate-pulse" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#faf6f8]">
                      {liveToast.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#cfc4ca]">
                      {liveToast.body}
                    </p>
                    <span className="btn-dolly-primary mt-2.5 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold">
                      <span>{dict.pwa.openLiveNow}</span>
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </div>
                </a>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => setLiveToast(null)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#cfc4ca] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Quick-Jump LIVE Pill (Bottom-Right when LIVE is active) */}
        <AnimatePresence>
          {!hideBottomChrome && liveStatus.isLive && (
            <motion.a
              id="floating-quick-live-pill"
              href={
                liveStatus.activeChannel === "room"
                  ? liveStatus.room.liveUrl
                  : liveStatus.dolly.liveUrl
              }
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, scale: 0.85, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 16 }}
              className="btn-dolly-primary live-pill-safe-pos fixed z-40 inline-flex items-center gap-2 rounded-full px-4 py-3 text-xs font-extrabold shadow-xl"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
              </span>
              <span>{dict.pwa.openLiveNow}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </motion.a>
          )}
        </AnimatePresence>

        <div className={hideBottomChrome ? "" : "main-safe-bottom"}>
          <main>{children}</main>
          {!hideBottomChrome && <Footer />}
        </div>
        <DollyMusicPlayer hidden={hideBottomChrome} />
        {!hideBottomChrome && <MobileAppTabBar isLive={liveStatus.isLive} />}
      </div>
    </PortalContext.Provider>
  );
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error("usePortal must be used within a PortalShell");
  }
  return ctx;
}
