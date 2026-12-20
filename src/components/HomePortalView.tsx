"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Download,
  ShieldCheck,
  Smartphone,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { withBasePath } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import type { DriveMomentsPayload } from "@/lib/drive";
import { ClockScheduleModule } from "./ClockScheduleModule";
import { DollySupporterExperience } from "./DollySupporterExperience";
import { DollyTarotArcade } from "./DollyTarotArcade";
import { DualLinksHub } from "./DualLinksHub";
import { HeroSection } from "./HeroSection";
import { MomentsGallery } from "./MomentsGallery";
import { usePortal } from "./PortalShell";
import { TikTokChannelShowcase } from "./TikTokChannelShowcase";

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

  // Smoothly play welcome video only while visible in viewport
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
      {/* 1. Clean Luxury Editorial Hero */}
      <HeroSection liveStatus={liveStatus} />

      {/* 2. Weekly Updated TikTok Channel Video & Link Showcase */}
      <TikTokChannelShowcase />

      {/* 3. Daily Tarot & Birthday Fortune Game + Pinned "Dolly" Song Fan Event */}
      <DollyTarotArcade />

      {/* 4. Signature Rose & Dream TikTok Gift Wishlist (Rose, Lion, Universe, Castle) */}
      <DollySupporterExperience />

      {/* 5. Real-Time Thailand Clock, Visitor Local Clock & 10-City World Clock Table */}
      <ClockScheduleModule isLive={liveStatus.isLive} />

      {/* 6. Moments Gallery (Exact 1:1 Photo & Video Fidelity — Zero Mismatched Thumbnails) */}
      <MomentsGallery initialMoments={initialMoments} limit={8} />

      <div className="mx-auto mt-7 flex w-full max-w-6xl justify-center px-4 sm:px-6">
        <Link
          href="/moments"
          className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-6 py-2.5 text-xs font-semibold text-[#e7dde2] transition-colors hover:border-white/25 hover:text-white sm:text-sm"
        >
          <span>{ui.homeViewAllMoments}</span>
          <ArrowRight className="h-4 w-4 text-[#d9a679]" />
        </Link>
      </div>

      {/* 4. Authentic Welcome Video & 1-on-1 Live-Translated Call Spotlight */}
      <section className="mx-auto mt-20 w-full max-w-6xl px-4 sm:mt-28 sm:px-6">
        <div className="editorial-card relative overflow-hidden rounded-[28px] p-6 sm:p-9">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            {/* Portrait 9:16 Verification Welcome Video — Uses EXACT extracted video frame poster */}
            <div className="relative mx-auto aspect-[9/16] w-full max-w-[250px] overflow-hidden rounded-[22px] border border-white/12 bg-[#0a090d] md:col-span-4">
              {introVideoFailed ? (
                <Image
                  src={withBasePath("/videos/poster-welcome.jpg")}
                  alt="VJ Dolly welcome reel"
                  fill
                  sizes="250px"
                  className="object-cover"
                />
              ) : (
                <video
                  ref={introVideoRef}
                  src={withBasePath("/videos/dolly-welcome.mp4")}
                  poster={withBasePath("/videos/poster-welcome.jpg")}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onError={() => setIntroVideoFailed(true)}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />

              <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 backdrop-blur-md">
                <ShieldCheck className="h-3 w-3" />
                <span>{ui.introVerifiedBadge}</span>
              </span>

              {!introVideoFailed && (
                <button
                  id="intro-video-unmute-btn"
                  type="button"
                  onClick={toggleIntroMute}
                  className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-[#e85d8a]"
                >
                  {introMuted ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5 text-[#f3c4d5]" />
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

            {/* Welcome Copy & Direct 1-on-1 Call CTA */}
            <div className="text-center md:col-span-8 md:text-start">
              <p className="text-[11px] font-semibold tracking-[0.24em] text-[#d9a679] uppercase">
                {ui.introVideoEyebrow}
              </p>

              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-[#faf6f8] sm:text-4xl">
                {ui.introVideoTitle}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#a699a1] sm:text-base">
                {ui.introVideoSubtitle}
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
                <Link
                  id="intro-start-video-call-cta"
                  href="/call"
                  className="btn-dolly-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold"
                >
                  <Video className="h-4 w-4" />
                  <span>{ui.homeCallCardCta}</span>
                </Link>

                <a
                  href="https://t.me/Family_Dolly_bot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/14 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-[#e7dde2] transition-colors hover:border-white/28 hover:text-white"
                >
                  <span>✈️ {ui.telegramShortBtn}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Official Links Hub */}
      <DualLinksHub liveStatus={liveStatus} />

      {/* 7. Clean PWA App Install Section */}
      <section className="mx-auto mt-16 w-full max-w-6xl px-4 sm:px-6">
        <div className="editorial-card rounded-[26px] p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-[#d9a679]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#faf6f8]">
                  {ui.homeInstallTitle}
                </h3>
                <p className="mt-0.5 text-xs text-[#9b8f96]">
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
              <Link
                href="/schedule"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 px-4 py-2.5 text-xs font-medium text-[#d7cdd2] hover:border-white/25 hover:text-white"
              >
                <span>{dict.nav.schedule}</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <p className="text-xs font-semibold text-[#e7dde2]">
                iOS — {ui.homeInstallIosTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#a699a1]">
                {ui.homeInstallIosSteps}
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-4">
              <p className="text-xs font-semibold text-[#e7dde2]">
                Android — {ui.homeInstallAndroidTitle}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#a699a1]">
                {ui.homeInstallAndroidSteps}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
