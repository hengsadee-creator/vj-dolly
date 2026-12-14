"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Globe,
  Loader2,
  PhoneIncoming,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useAuth } from "@/context/AuthContext";
import { useInAppBrowserDetector } from "@/hooks/useInAppBrowserDetector";
import { LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import { getInAppBrowserCopy } from "@/i18n/inAppBrowserCopy";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import type { SupportedLang } from "@/i18n/types";
import { BeautyVideoCallStudio } from "./BeautyVideoCallStudio";
import { InAppBrowserOverlay } from "./InAppBrowserOverlay";
import {
  checkPreCallMediaCompatibility,
  MediaPermissionGuideCard,
  type MediaCheckIssue,
} from "./MediaPermissionGuideCard";

import { usePortal } from "./PortalShell";

const AVAILABILITY_LABEL: Record<
  "online" | "busy" | "offline",
  { en: string; th: string; dot: string; badgeClass: string }
> = {
  online: {
    en: "Dolly is Online — Ready for 1-on-1 Call",
    th: "ดอลลี่ออนไลน์ — พร้อมรับสายวิดีโอคอล",
    dot: "bg-emerald-400",
    badgeClass: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  },
  busy: {
    en: "Dolly is Busy on Another Call — Queue Open",
    th: "ดอลลี่กำลังติดสายอื่น — กดต่อคิวไว้ได้เลย",
    dot: "bg-amber-400",
    badgeClass: "border-amber-400/40 bg-amber-500/15 text-amber-200",
  },
  offline: {
    en: "Dolly is Currently Offline / Resting",
    th: "ตอนนี้ดอลลี่พักผ่อนอยู่ (ออฟไลน์)",
    dot: "bg-zinc-400",
    badgeClass: "border-white/20 bg-white/10 text-[#cbb6c2]",
  },
};

export function DirectVideoCallLobby() {
  const router = useRouter();
  const { user, effectiveFanId, updateProfile } = useAuth();
  const { lang, setLanguage } = useLanguage();
  const { liveStatus } = usePortal();
  const ui = getPortalUiCopy(lang);
  const inAppCopy = getInAppBrowserCopy(lang);
  const inApp = useInAppBrowserDetector("/call");
  const avail =
    AVAILABILITY_LABEL[liveStatus.callAvailability ?? "online"] ??
    AVAILABILITY_LABEL.online;

  const [nickname, setNickname] = useState(
    () => (user?.name && user.name !== "Dolly's Fan" ? user.name : "")
  );
  const [studioOpen, setStudioOpen] = useState(false);
  const [incomingCallFromDolly, setIncomingCallFromDolly] = useState(false);
  const [checkingMedia, setCheckingMedia] = useState(false);
  const [mediaIssue, setMediaIssue] = useState<MediaCheckIssue>(null);

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

  // Listen for incoming video calls initiated by VJ Dolly from /admin
  const checkIncoming = useCallback(async () => {
    if (!effectiveFanId) return;
    try {
      const res = await fetch(
        `${apiBase}/api/call?fanId=${encodeURIComponent(effectiveFanId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        callSession?: { status?: string; initiatedBy?: "fan" | "dolly" } | null;
      };
      const sess = data.callSession;
      setIncomingCallFromDolly(
        Boolean(sess && sess.status === "ringing" && sess.initiatedBy === "dolly")
      );
    } catch {
      // Ignore transient network failures
    }
  }, [apiBase, effectiveFanId]);

  useEffect(() => {
    const initId = window.setTimeout(() => void checkIncoming(), 0);
    const id = window.setInterval(() => void checkIncoming(), 3000);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [checkIncoming]);

  const resolvedFanName =
    nickname.trim() ||
    (user?.name && user.name !== "Dolly's Fan"
      ? user.name
      : `Fan ${effectiveFanId.slice(-4).toUpperCase()}`);

  const handleStartCall = async () => {
    // 1. Fresh in-app browser check on click
    const freshInApp = inApp.recheck();
    if (freshInApp.isInAppBrowser) {
      if (freshInApp.isAndroid) {
        inApp.openInAndroidChrome("/call");
      }
      return;
    }

    // 2. Pre-call media compatibility & permission check
    setCheckingMedia(true);
    setMediaIssue(null);
    const issue = await checkPreCallMediaCompatibility();
    setCheckingMedia(false);

    if (issue) {
      setMediaIssue(issue);
      return;
    }

    if (nickname.trim()) {
      updateProfile({ name: nickname.trim() });
    }
    setStudioOpen(true);
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col justify-between px-4 py-5 sm:py-8">
      {/* Full-Screen In-App Browser Blocker Overlay when landing directly on /call from TikTok/IG/LINE/FB/Telegram */}
      <InAppBrowserOverlay
        open={inApp.isInAppBrowser}
        info={inApp}
        targetPath="/call"
        allowDismiss
        onClose={() => router.push("/")}
      />

      {/* Minimal Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#ffb6d9]/20 bg-[#15111d]/85 px-3.5 py-2 text-xs font-semibold text-[#ffd6e9] transition-colors hover:border-[#ff4d94] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{ui.callBackHome}</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>{ui.callNoLoginBadge}</span>
        </span>
      </div>

      {/* Center Direct Video Call Card */}
      <div className="my-auto py-5">
        {incomingCallFromDolly && !studioOpen && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-[24px] border border-[#ff4d94] bg-gradient-to-r from-[#ff2e88]/35 via-[#ff4d94]/25 to-[#ff2e88]/35 px-4 py-3.5 shadow-[0_14px_38px_-10px_rgba(255,46,136,0.85)]">
            <div className="flex items-center gap-2.5">
              <PhoneIncoming className="h-5 w-5 animate-bounce text-white" />
              <p className="text-xs font-extrabold text-white sm:text-sm">
                {ui.callIncomingBanner}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleStartCall()}
              className="btn-dolly-primary shrink-0 rounded-full px-4 py-2 text-xs font-extrabold"
            >
              {ui.callAnswerNowBtn}
            </button>
          </div>
        )}

        {/* Illustrated Camera/Mic Permission Recovery Card if previously denied or unsupported */}
        {mediaIssue && (
          <div className="mb-4">
            <MediaPermissionGuideCard
              issue={mediaIssue}
              onRetry={() => void handleStartCall()}
              onDismiss={() => setMediaIssue(null)}
            />
          </div>
        )}

        <div className="glass-dolly relative overflow-hidden rounded-[34px] p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(255,77,148,0.65) 0%, transparent 72%)",
            }}
          />

          {/* Verified Portrait Header */}
          <div className="relative flex flex-col items-center text-center">
            <div className="relative">
              <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[#ff2e88] via-[#ffb6d9] to-[#ff4d94] opacity-80 blur-[4px]" />
              <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-[#ffd6e9]/70 bg-[#121016]">
                <Image
                  src={PROFILE_CONFIG.heroAssets.avatar}
                  alt={PROFILE_CONFIG.stageName}
                  fill
                  sizes="96px"
                  className="object-cover object-top"
                  priority
                />
              </div>
              <span className="absolute right-1 bottom-1 flex h-4 w-4">
                {liveStatus.callAvailability === "online" && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-4 w-4 rounded-full border-2 border-[#121016] ${avail.dot}`}
                />
              </span>
            </div>

            <div
              className={`mt-3.5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold ${avail.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${avail.dot}`} />
              <span>{lang === "th" ? avail.th : avail.en}</span>
            </div>

            <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.24em] text-[#ff4d94] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{ui.callLobbyEyebrow}</span>
            </p>
            <h1 className="mt-1.5 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#fff5f9]">
              {ui.callLobbyTitle}
            </h1>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#cbb6c2] sm:text-sm">
              {ui.callLobbySubtitle}
            </p>
          </div>

          {/* Minimal 2-Field Instant Call Setup (Language + Optional Nickname) */}
          <div className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="call-lobby-lang"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#ffd6e9]"
              >
                <Globe className="h-3.5 w-3.5 text-[#ff4d94]" />
                <span>{ui.callLanguageLabel}</span>
              </label>
              <select
                id="call-lobby-lang"
                value={lang}
                onChange={(e) => setLanguage(e.target.value as SupportedLang)}
                className="w-full rounded-2xl border border-[#ffb6d9]/22 bg-[#120f19] px-4 py-3 text-sm font-medium text-[#fff5f9] focus:border-[#ff4d94] focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.flag} {opt.nativeName} ({opt.englishName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="call-lobby-nickname"
                className="mb-1.5 block text-xs font-semibold text-[#ffd6e9]"
              >
                {ui.callNicknameLabel}
              </label>
              <input
                id="call-lobby-nickname"
                type="text"
                maxLength={40}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={ui.callNicknamePlaceholder}
                className="w-full rounded-2xl border border-[#ffb6d9]/22 bg-[#120f19] px-4 py-3 text-sm text-[#fff5f9] placeholder-[#7e6a77] focus:border-[#ff4d94] focus:outline-none"
              />
            </div>

            {/* Single Primary Direct Video Call CTA */}
            <button
              id="lobby-start-video-call-btn"
              type="button"
              disabled={checkingMedia}
              onClick={() => void handleStartCall()}
              className="btn-dolly-primary mt-2 flex w-full items-center justify-center gap-2.5 rounded-full px-6 py-4 text-base font-extrabold shadow-[0_16px_40px_-8px_rgba(255,46,136,0.85)] transition-transform active:scale-[0.98] disabled:opacity-70"
            >
              {checkingMedia ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>{inAppCopy.permChecking}</span>
                </>
              ) : (
                <>
                  <Video className="h-5 w-5" />
                  <span>{ui.callStartBtn}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Trust Footer Note */}
      <p className="text-center text-[11px] leading-relaxed text-[#9e8a96]">
        🔒 {ui.callPrivacyNote}
      </p>

      {/* Auto-Starting Portrait 9:16 Video Call with Live 2-Way Subtitles */}
      {studioOpen && (
        <BeautyVideoCallStudio
          open={studioOpen}
          role="fan"
          fanId={effectiveFanId}
          fanName={resolvedFanName}
          fanLang={lang}
          autoConnect
          onClose={() => setStudioOpen(false)}
        />
      )}
    </div>
  );
}
