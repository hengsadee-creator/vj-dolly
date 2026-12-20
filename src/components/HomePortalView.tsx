"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Download,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import type { DriveMomentsPayload } from "@/lib/drive";
import { ClockScheduleModule } from "./ClockScheduleModule";
import {
  DollySupporterExperience,
  PlatformWelcomeRibbon,
} from "./DollySupporterExperience";
import { DualLinksHub } from "./DualLinksHub";
import { HeroSection } from "./HeroSection";
import { MomentsGallery } from "./MomentsGallery";
import { usePortal } from "./PortalShell";

interface HomePortalViewProps {
  initialMoments: DriveMomentsPayload;
}

export function HomePortalView({ initialMoments }: HomePortalViewProps) {
  const { lang, dict } = useLanguage();
  const ui = getPortalUiCopy(lang);
  const { liveStatus, appDownloads, openSettings } = usePortal();

  const introVideoRef = useRef<HTMLVideoElement>(null);
  const [introMuted, setIntroMuted] = useState(true);
  const [introVideoFailed, setIntroVideoFailed] = useState(false);

  // Smoothly play welcome video only while visible in viewport (saves mobile battery & prevents frame drops)
  useEffect(() => {
    const video = introVideoRef.current;
    if (!video || introVideoFailed || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          void video.play().catch(() => {});
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, [introVideoFailed]);

  const toggleIntroMute = () => {
    const next = !introMuted;
    setIntroMuted(next);
    if (introVideoRef.current) {
      introVideoRef.current.muted = next;
      void introVideoRef.current.play().catch(() => {});
    }
  };

  return (
    <>
      {/* 1. Focused Editorial Hero (Emotional Connection First) */}
      <HeroSection liveStatus={liveStatus} />

      {/* 1B. Platform-Aware Personal Welcome Ribbon (TikTok/IG/FB/LINE/Google/Direct) */}
      <PlatformWelcomeRibbon />

      {/* 2. Authentic Intro / Verification Video Banner (Builds Immediate International Trust) */}
      <section className="mx-auto mt-8 w-full max-w-6xl px-4 sm:mt-12 sm:px-6">
        <div className="glass-dolly relative overflow-hidden rounded-[32px] p-5 sm:p-7">
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            {/* Portrait 9:16 Verification Welcome Video */}
            <div className="relative mx-auto aspect-[9/16] w-full max-w-[270px] overflow-hidden rounded-[26px] border border-[#ffb6d9]/30 bg-[#0d0a12] shadow-[0_24px_60px_-20px_rgba(255,46,136,0.55)] md:col-span-4 md:max-w-[260px]">
              {introVideoFailed ? (
                <Image
                  src={PROFILE_CONFIG.heroAssets.primaryPortrait}
                  alt="VJ Dolly welcome portrait"
                  fill
                  sizes="270px"
                  className="object-cover"
                  style={{ objectPosition: "50% 24%" }}
                />
              ) : (
                <video
                  ref={introVideoRef}
                  src={withBasePath("/videos/dolly-welcome.mp4")}
                  poster={PROFILE_CONFIG.heroAssets.primaryPortrait}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onError={() => setIntroVideoFailed(true)}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

              <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-black/65 px-2.5 py-1 text-[10px] font-bold text-emerald-300 backdrop-blur-md">
                <ShieldCheck className="h-3 w-3" />
                <span>{ui.introVerifiedBadge}</span>
              </span>

              {!introVideoFailed && (
                <button
                  id="intro-video-unmute-btn"
                  type="button"
                  onClick={toggleIntroMute}
                  className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-[#ff4d94]"
                >
                  {introMuted ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-[#ff7bb6]" />
                      <span>{ui.introTapUnmute}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
                      <span>{ui.introTapMute}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Welcome Copy & Direct 1-on-1 Video Call CTA */}
            <div className="text-center md:col-span-8 md:text-start">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/35 bg-[#ff4d94]/14 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#ffd6e9] uppercase">
                <Sparkles className="h-3.5 w-3.5 text-[#ff4d94]" />
                <span>{ui.introVideoEyebrow}</span>
              </p>

              <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9] sm:text-4xl">
                {ui.introVideoTitle}
              </h2>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#cbb6c2] sm:text-base">
                {ui.introVideoSubtitle}
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
                <Link
                  id="intro-start-video-call-cta"
                  href="/call"
                  className="btn-dolly-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold shadow-[0_14px_34px_-8px_rgba(255,46,136,0.8)]"
                >
                  <Video className="h-4.5 w-4.5" />
                  <span>{ui.homeCallCardCta}</span>
                </Link>

                <a
                  href="https://t.me/Family_Dolly_bot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#2AABEE]/45 bg-[#2AABEE]/14 px-6 py-3.5 text-sm font-semibold text-[#bae6fd] transition-colors hover:bg-[#2AABEE] hover:text-white"
                >
                  <span>✈️ {ui.telegramShortBtn}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2B. Warm Lucky Charm Story, Interactive Good-Luck Spark, TOP-1919 Voluntary Gift Magic & Viral Share */}
      <DollySupporterExperience />

      {/* 3. Live Thailand Clock & Personal Local Showtime */}
      <ClockScheduleModule isLive={liveStatus.isLive} />

      {/* 4. Curated Official Moments Preview (4 highlights -> full gallery) */}
      <MomentsGallery initialMoments={initialMoments} limit={4} />

      <div className="mx-auto mt-6 flex w-full max-w-6xl justify-center px-4 sm:px-6">
        <Link
          href="/moments"
          className="glass-card-interactive inline-flex items-center gap-2 rounded-full border border-[#ffb6d9]/25 bg-[#16111e]/85 px-6 py-3 text-xs font-semibold text-[#ffd6e9] hover:border-[#ff4d94] hover:bg-[#ff4d94]/16 hover:text-white sm:text-sm"
        >
          <span>{ui.homeViewAllMoments}</span>
          <ArrowRight className="h-4 w-4 text-[#ff4d94]" />
        </Link>
      </div>

      {/* 5. Direct 1-on-1 Live Video Call Invite Card */}
      <section className="mx-auto mt-16 w-full max-w-6xl px-4 sm:mt-22 sm:px-6">
        <div className="glass-dolly relative overflow-hidden rounded-[32px] p-6 sm:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full opacity-30 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(255,77,148,0.6) 0%, transparent 70%)",
            }}
          />

          <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/35 bg-[#ff4d94]/14 px-3 py-1 text-[11px] font-semibold text-[#ffd6e9]">
                <Video className="h-3.5 w-3.5 text-[#ff4d94]" />
                <span>{ui.homeCallCardBadge}</span>
              </span>

              <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9] sm:text-3xl">
                {ui.homeCallCardTitle}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#cbb6c2]">
                {ui.homeCallCardDesc}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row lg:col-span-4 lg:justify-end">
              <Link
                href="/call"
                className="btn-dolly-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-sm font-bold shadow-[0_14px_34px_-8px_rgba(255,46,136,0.8)]"
              >
                <Video className="h-4.5 w-4.5" />
                <span>{ui.homeCallCardCta}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Official Links Hub (Personal + TikTok Coins + TOP-1919 + Localized Telegram) */}
      <DualLinksHub liveStatus={liveStatus} />

      {/* 7. Clean, Non-Intrusive PWA App Install Prompt (iOS + Android Step-by-Step) */}
      <section className="mx-auto mt-14 w-full max-w-6xl px-4 sm:px-6">
        <div className="glass-dolly rounded-[30px] p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ff4d94]/18 text-[#ff4d94]">
                <Smartphone className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9] sm:text-xl">
                  {ui.homeInstallTitle}
                </h3>
                <p className="mt-0.5 text-xs text-[#b6a3ae] sm:text-sm">
                  {ui.homeInstallSubtitle} ({appDownloads.toLocaleString()}+)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openSettings(3)}
                className="btn-dolly-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{ui.homeInstallCta}</span>
              </button>
              <a
                href="https://t.me/Family_Dolly_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2AABEE]/45 bg-[#2AABEE]/16 px-4 py-2.5 text-xs font-semibold text-[#bae6fd] transition-colors hover:bg-[#2AABEE] hover:text-white"
              >
                <span>✈️ {ui.telegramShortBtn}</span>
              </a>
              <Link
                href="/schedule"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/22 px-4 py-2.5 text-xs font-medium text-[#e5d2dc] hover:border-[#ff4d94] hover:text-white"
              >
                <span>{dict.nav.schedule}</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Step-by-Step iOS & Android Visual Instructions */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#ffb6d9]/14 bg-[#130f1a]/80 p-4">
              <p className="text-xs font-bold text-[#ffb6d9]">
                🍎 {ui.homeInstallIosTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#d9c7d2]">
                {ui.homeInstallIosSteps}
              </p>
            </div>
            <div className="rounded-2xl border border-[#ffb6d9]/14 bg-[#130f1a]/80 p-4">
              <p className="text-xs font-bold text-[#ffb6d9]">
                🤖 {ui.homeInstallAndroidTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#d9c7d2]">
                {ui.homeInstallAndroidSteps}
              </p>
            </div>
          </div>

          <p className="mt-3 text-center text-[11px] text-[#9f8a96] sm:text-start">
            ✨ {ui.homeInstallWebNote}
          </p>
        </div>
      </section>
    </>
  );
}
