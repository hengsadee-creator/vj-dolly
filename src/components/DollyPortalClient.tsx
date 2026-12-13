"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Radio, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import type { DriveMomentsPayload } from "@/lib/drive";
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
import { ClockScheduleModule } from "./ClockScheduleModule";
import { DualLinksHub } from "./DualLinksHub";
import { FirstVisitGate } from "./FirstVisitGate";
import { FloatingHeader } from "./FloatingHeader";
import { Footer } from "./Footer";
import { HeroSection } from "./HeroSection";
import { MobileAppTabBar } from "./MobileAppTabBar";
import { MomentsGallery } from "./MomentsGallery";
import { PwaInstallAlertHub } from "./PwaInstallAlertHub";

interface DollyPortalClientProps {
  initialMoments: DriveMomentsPayload;
  initialLiveStatus: LiveStatusResponse;
}

interface LiveToastState {
  title: string;
  body: string;
  url: string;
}

function readAlertPrefs(): AlertPreferences {
  try {
    const raw = window.localStorage.getItem(ALERT_PREFS_KEY);
    if (!raw) return DEFAULT_ALERT_PREFS;
    return { ...DEFAULT_ALERT_PREFS, ...(JSON.parse(raw) as Partial<AlertPreferences>) };
  } catch {
    return DEFAULT_ALERT_PREFS;
  }
}

export function DollyPortalClient({
  initialMoments,
  initialLiveStatus,
}: DollyPortalClientProps) {
  const { dict } = useLanguage();
  const [liveStatus, setLiveStatus] =
    useState<LiveStatusResponse>(initialLiveStatus);
  const [platform] = useState<DevicePlatform>(() => detectDevicePlatform());
  const [isStandalone, setIsStandalone] = useState<boolean>(() =>
    isStandalonePwa()
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [liveToast, setLiveToast] = useState<LiveToastState | null>(null);

  const prevLiveRef = useRef({
    dolly: initialLiveStatus.dolly.isLive,
    room: initialLiveStatus.room.isLive,
  });

  // Register PWA Service Worker & listen for cross-platform native install prompt
  useEffect(() => {
    void registerPwaServiceWorker();

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const showToast = useCallback((payload: LiveToastState) => {
    setLiveToast(payload);
  }, []);

  // Poll real-time TikTok LIVE status every 30s and automatically alert phone when Dolly or TOP-1919 goes LIVE
  useEffect(() => {
    const customApiUrl = process.env.NEXT_PUBLIC_LIVE_API_URL?.trim();
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    const endpoint = customApiUrl || (isStaticExport ? null : "/api/live-status");
    if (!endpoint) return;

    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(endpoint, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as LiveStatusResponse;
        if (!active) return;

        const prefs = readAlertPrefs();

        // Trigger real phone notification + in-app alert banner on LIVE transition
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
        // Keep last known status silently
      }
    };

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

  const handleTriggerNativeInstall = useCallback(async () => {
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
      // Fallback to guided install modal
    }
    return false;
  }, [deferredPrompt]);

  const handleHeaderQuickInstall = useCallback(() => {
    if (deferredPrompt) {
      void handleTriggerNativeInstall();
    } else {
      document.getElementById("alerts")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [deferredPrompt, handleTriggerNativeInstall]);

  return (
    <div className="relative min-h-dvh">
      <AmbientBackdrop />
      <FirstVisitGate />
      <FloatingHeader
        isLive={liveStatus.isLive}
        isStandalone={isStandalone}
        onQuickInstall={handleHeaderQuickInstall}
      />

      {/* Floating Real-Time LIVE Notification Toast */}
      <AnimatePresence>
        {liveToast && (
          <motion.div
            id="live-alert-toast"
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.96 }}
            className="fixed inset-x-3 top-20 z-50 mx-auto max-w-md sm:inset-x-auto sm:right-6 sm:top-24"
          >
            <div className="glass-dolly flex items-start gap-3.5 rounded-[24px] border-[#ff4d94]/60 p-4 shadow-[0_24px_60px_-14px_rgba(255,46,136,0.55)]">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ff2e88] text-white">
                <Radio className="h-5 w-5 animate-pulse" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#fff5f9]">
                  {liveToast.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#dfc8d4]">
                  {liveToast.body}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <a
                    href={liveToast.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-dolly-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <span>{dict.pwa.openLiveNow}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setLiveToast(null)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#ffb6d9]/20 text-[#d5c1cc] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main>
        <HeroSection liveStatus={liveStatus} />
        <ClockScheduleModule isLive={liveStatus.isLive} />
        <PwaInstallAlertHub
          platform={platform}
          isStandalone={isStandalone}
          deferredPrompt={deferredPrompt}
          liveStatus={liveStatus}
          onTriggerNativeInstall={handleTriggerNativeInstall}
          onInAppLiveToast={showToast}
        />
        <DualLinksHub liveStatus={liveStatus} />
        <MomentsGallery initialMoments={initialMoments} />
      </main>

      <Footer />
      <MobileAppTabBar isLive={liveStatus.isLive} />
    </div>
  );
}
