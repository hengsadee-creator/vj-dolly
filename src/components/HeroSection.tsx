"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ExternalLink,
  MessageCircleHeart,
  Music2,
  Radio,
  Sparkles,
  Video,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import {
  DOLLY_MUSIC_STATE_EVENT,
  DOLLY_MUSIC_TOGGLE_EVENT,
} from "@/lib/audio";
import type { LiveStatusResponse } from "@/lib/tiktok-live";
import { getThailandClockSnapshot } from "@/lib/time";

interface HeroSectionProps {
  liveStatus: LiveStatusResponse | null;
}

const DOLLY_DIRECT_TIKTOK_URL =
  "https://www.tiktok.com/@naomimouymumu?_r=1&_t=ZS-9CNbhwWcdVJ";

export function HeroSection({ liveStatus }: HeroSectionProps) {
  const { lang, dict, locale } = useLanguage();
  const ui = getPortalUiCopy(lang);
  const isThai = lang === "th";
  const [countdownText, setCountdownText] = useState<string>("");
  const [inWindow, setInWindow] = useState<boolean>(false);
  const [musicPlaying, setMusicPlaying] = useState<boolean>(false);

  useEffect(() => {
    const tick = () => {
      const snap = getThailandClockSnapshot(new Date(), locale);
      setInWindow(snap.isWithinRegularWindow);
      const h = String(snap.countdown.hours).padStart(2, "0");
      const m = String(snap.countdown.minutes).padStart(2, "0");
      const s = String(snap.countdown.seconds).padStart(2, "0");
      setCountdownText(
        `${h}${dict.hero.hoursShort} ${m}${dict.hero.minutesShort} ${s}${dict.hero.secondsShort}`
      );
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [dict.hero.hoursShort, dict.hero.minutesShort, dict.hero.secondsShort, locale]);

  useEffect(() => {
    const onMusicState = (event: Event) => {
      const custom = event as CustomEvent<{ isPlaying?: boolean }>;
      setMusicPlaying(Boolean(custom.detail?.isPlaying));
    };
    window.addEventListener(DOLLY_MUSIC_STATE_EVENT, onMusicState);
    return () => {
      window.removeEventListener(DOLLY_MUSIC_STATE_EVENT, onMusicState);
    };
  }, []);

  const isLive = Boolean(liveStatus?.isLive);
  const isDollyLive = liveStatus?.activeChannel === "dolly";
  const isRoomLive = liveStatus?.activeChannel === "room";

  const liveCtaHref = isRoomLive
    ? `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`
    : `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`;

  const marqueeItems = isThai
    ? [
        "✨ VJ DOLLY • @naomimouymumu",
        "💃 ดาวเด่นห้องเต้น TOP-1919 (@top1919s)",
        "🌸 นุ่มนิ่ม อบอุ่น ยิ้มหวาน พลังบวกแห่งความโชคดี",
        "💬 ทักแชทใน TikTok ได้เลย ดอลลี่ตอบเองทุกข้อความ",
        "🌍 วิดีโอคอลแปลสด 13 ภาษาทั่วโลก",
        "⏰ ไลฟ์สดทุกวัน 04:00–08:00 น. เวลาไทย",
      ]
    : [
        "✨ VJ DOLLY • @naomimouymumu",
        "💃 OFFICIAL STAR AT TOP-1919 (@top1919s)",
        "🌸 SOFT, CURVY & RADIANT • YOUR THAI LUCKY CHARM",
        "💬 DM ME ON TIKTOK — DOLLY REPLIES PERSONALLY",
        "🌍 1-ON-1 VIDEO CALL IN 13 LANGUAGES",
        "⏰ DAILY SHOWTIME 04:00–08:00 ICT",
      ];

  return (
    <section
      id="top"
      className="relative mx-auto w-full max-w-6xl px-4 pt-24 pb-4 sm:px-6 sm:pt-32"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
        {/* Left Editorial Column */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="order-2 flex flex-col items-start lg:order-1 lg:col-span-7"
        >
          {/* Real-Time TikTok LIVE / Offline Status Pill */}
          <div id="live-status-banner" className="mb-5 w-full sm:w-auto">
            {isLive ? (
              <a
                href={liveCtaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 rounded-full border border-[#ff4d94]/70 bg-gradient-to-r from-[#ff2e88]/30 via-[#ff4d94]/20 to-[#ff2e88]/12 px-4 py-2 text-xs font-semibold tracking-wider text-[#fff5f9] shadow-[0_0_32px_-6px_rgba(255,46,136,0.85)] transition-transform hover:scale-[1.02]"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff2e88] opacity-90" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ff4d94]" />
                </span>
                <Radio className="h-3.5 w-3.5 text-[#ffb6d9]" />
                <span>
                  {isDollyLive
                    ? dict.hero.liveNowBadge
                    : dict.hero.liveNowRoomBadge}
                </span>
                <ExternalLink className="h-3 w-3 text-[#ffb6d9] transition-transform group-hover:translate-x-0.5" />
              </a>
            ) : (
              <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full border border-[#ffb6d9]/18 bg-[#18131f]/80 px-4 py-2 text-xs text-[#e7d4df] backdrop-blur-md">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#ffb6d9]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      inWindow ? "animate-pulse bg-[#ff4d94]" : "bg-[#ffb6d9]/70"
                    }`}
                  />
                  {inWindow
                    ? dict.hero.activeWindowNote
                    : dict.hero.offlineStatusPrefix}
                </span>
                <span className="text-[#6f5d68]">•</span>
                <span className="text-[#c6b2bd]">
                  {dict.hero.nextLivePrefix}:{" "}
                  <strong className="font-semibold text-[#fff5f9]">
                    {dict.hero.dailyLiveWindowShort}
                  </strong>
                </span>
                {!inWindow && countdownText && (
                  <>
                    <span className="hidden text-[#6f5d68] sm:inline">•</span>
                    <span className="tabular-nums rounded-full bg-[#ff4d94]/16 px-2 py-0.5 text-[11px] font-semibold text-[#ffb6d9]">
                      {dict.hero.nextLiveCountdownLabel} {countdownText}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Editorial Title Lockup */}
          <p className="font-[family-name:var(--font-editorial)] text-base italic tracking-wide text-[#ffb6d9] sm:text-lg">
            {dict.hero.officialPortal}
          </p>

          <h1 className="mt-1.5 bg-gradient-to-r from-[#fff5f9] via-[#ffd6e9] to-[#ff8dbd] bg-clip-text font-[family-name:var(--font-display)] text-5xl leading-[0.96] font-extrabold tracking-[-0.03em] text-transparent sm:text-7xl lg:text-[5.25rem]">
            VJ DOLLY
          </h1>

          {/* Role & Verified Handles Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/30 bg-[#ff4d94]/12 px-3.5 py-1 font-medium text-[#ffd6e9]">
              <Sparkles className="h-3.5 w-3.5 text-[#ff4d94]" />
              {dict.hero.role}
            </span>
            <a
              href={DOLLY_DIRECT_TIKTOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#ffb6d9]/20 bg-[#16121c]/80 px-3 py-1 text-xs font-semibold text-[#ffe2f0] transition-colors hover:border-[#ff4d94] hover:bg-[#ff4d94]/18 hover:text-white"
            >
              @{PROFILE_CONFIG.tiktokUsername}
            </a>
            <a
              href={`https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#ffb6d9]/14 bg-[#16121c]/80 px-3 py-1 text-xs font-medium text-[#ffb6d9]/90 transition-colors hover:border-[#ff4d94]/45 hover:text-[#fff5f9]"
            >
              {PROFILE_CONFIG.agencyDisplayName}
            </a>
          </div>

          {/* Warm Localized Bio */}
          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#d9c7d2] sm:text-lg">
            {dict.hero.bio}
          </p>

          {/* Conditional Primary & Secondary CTAs + Direct TikTok DM + Music Trigger */}
          <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            {isLive ? (
              <>
                <a
                  id="hero-primary-live-cta"
                  href={liveCtaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-dolly-primary inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4 text-sm font-extrabold tracking-wide shadow-[0_14px_38px_-8px_rgba(255,46,136,0.85)]"
                >
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
                  </span>
                  <Radio className="h-4.5 w-4.5" />
                  <span>
                    {isRoomLive && !isDollyLive
                      ? `🔴 LIVE NOW — ${dict.hero.joinRoomLiveCta}`
                      : `🔴 LIVE NOW — ${dict.hero.joinLiveCta}`}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-90" />
                </a>

                <Link
                  id="hero-video-call-cta"
                  href="/call"
                  className="glass-card-interactive inline-flex items-center justify-center gap-2 rounded-full border border-[#ffb6d9]/25 bg-[#16121c]/80 px-6 py-4 text-sm font-semibold text-[#ffd6e9] hover:border-[#ff4d94]/60 hover:bg-[#ff4d94]/16 hover:text-white"
                >
                  <Video className="h-4.5 w-4.5 text-[#ff4d94]" />
                  <span>{ui.heroVideoCallCta}</span>
                </Link>
              </>
            ) : (
              <>
                <a
                  id="hero-tiktok-profile-cta"
                  href={DOLLY_DIRECT_TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-dolly-primary inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4 text-sm font-extrabold tracking-wide shadow-[0_14px_38px_-8px_rgba(255,46,136,0.8)]"
                >
                  <MessageCircleHeart className="h-4.5 w-4.5" />
                  <span>
                    {isThai
                      ? "ทักคุยกับดอลลี่ใน TikTok (ตอบเอง!)"
                      : "DM Dolly on TikTok (Replies Personally!)"}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-90" />
                </a>

                <Link
                  id="hero-video-call-cta"
                  href="/call"
                  className="glass-card-interactive inline-flex items-center justify-center gap-2 rounded-full border border-[#ffb6d9]/28 bg-[#16121c]/85 px-6 py-4 text-sm font-semibold text-[#ffd6e9] hover:border-[#ff4d94]/60 hover:bg-[#ff4d94]/16 hover:text-white"
                >
                  <Video className="h-4.5 w-4.5 text-[#ff4d94]" />
                  <span>{ui.heroVideoCallCta}</span>
                </Link>
              </>
            )}

            <button
              id="hero-play-music-cta"
              type="button"
              onClick={() =>
                window.dispatchEvent(new Event(DOLLY_MUSIC_TOGGLE_EVENT))
              }
              className={`glass-card-interactive inline-flex items-center justify-center gap-2 rounded-full border px-5 py-4 text-sm font-semibold transition-all ${
                musicPlaying
                  ? "border-[#ff4d94] bg-[#ff4d94]/22 text-white shadow-[0_0_24px_-4px_rgba(255,46,136,0.7)]"
                  : "border-[#ffb6d9]/22 bg-[#16121c]/80 text-[#ffd6e9] hover:border-[#ff4d94]/60 hover:text-white"
              }`}
            >
              <Music2
                className={`h-4 w-4 text-[#ff7bb6] ${
                  musicPlaying ? "animate-bounce" : ""
                }`}
              />
              <span>
                {musicPlaying
                  ? isThai
                    ? "กำลังเล่นเพลงดอลลี่"
                    : "Playing Music"
                  : isThai
                    ? "ฟังเพลงดอลลี่"
                    : "Play Music"}
              </span>
            </button>
          </div>

          {/* Global Credibility & Warmth Trust Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#cbb6c2]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {isThai
                ? "รองรับแฟนคลับ 13 ภาษาทั่วโลก"
                : "13 Global Languages Supported"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d94]" />
              {isThai
                ? "เปิดได้ทุกอุปกรณ์ iPhone • Android • iPad • PC"
                : "Works on iPhone • Android • iPad • Desktop"}
            </span>
          </div>
        </motion.div>

        {/* Right Asymmetrical Editorial Portrait Composition */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="relative order-1 mx-auto w-full max-w-[360px] sm:max-w-[420px] lg:order-2 lg:col-span-5 lg:max-w-none"
        >
          {/* Ambient rose halo behind portrait */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-[40px] opacity-55 blur-3xl"
            style={{
              background:
                "radial-gradient(circle at 50% 45%, rgba(255, 77, 148, 0.42) 0%, rgba(255, 182, 217, 0.1) 52%, transparent 75%)",
            }}
          />

          {/* Main Framed Portrait */}
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[34px] border border-[#ffb6d9]/28 bg-[#14111a] shadow-[0_32px_80px_-24px_rgba(0,0,0,0.88)]">
            <Image
              src={PROFILE_CONFIG.heroAssets.primaryPortrait}
              alt={`${PROFILE_CONFIG.stageName} (@${PROFILE_CONFIG.tiktokUsername}) official portrait — Warm & Curvy Thai Dance VJ`}
              fill
              priority
              sizes="(max-width: 1024px) 92vw, 440px"
              className="object-cover transition-transform duration-700 hover:scale-[1.03]"
              style={{ objectPosition: "50% 22%" }}
            />
            {/* Velvety bottom editorial vignette */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#09090d]/92 via-[#09090d]/35 to-transparent" />

            {/* Corner Editorial Stamps */}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 rounded-full border border-[#ffd6e9]/25 bg-[#09090d]/60 px-3 py-1 text-[11px] font-medium text-[#fff5f9] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d94]" />
                <span>@{PROFILE_CONFIG.tiktokUsername}</span>
              </div>
              <span className="rounded-full border border-[#ffb6d9]/25 bg-[#ff4d94]/26 px-3 py-1 text-[11px] font-semibold text-[#fff5f9] backdrop-blur-md">
                04:00–08:00 ICT
              </span>
            </div>

            {/* Bottom Signature Caption inside frame */}
            <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3">
              <div>
                <p className="font-[family-name:var(--font-editorial)] text-lg italic text-[#ffd6e9]">
                  {PROFILE_CONFIG.displayName} • Your Lucky Charm ✨
                </p>
                <p className="text-[11px] tracking-[0.18em] text-[#cbb6c2] uppercase">
                  {PROFILE_CONFIG.agencyShortName} • THAILAND
                </p>
              </div>
            </div>
          </div>

          {/* Floating Secondary Stage Snapshot (Editorial Accent) */}
          <motion.a
            href="#moments"
            aria-label="Preview stage moments"
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            className="group absolute -right-3 -bottom-5 hidden w-28 overflow-hidden rounded-2xl border border-[#ffb6d9]/32 bg-[#14111a] p-1 shadow-[0_20px_50px_-14px_rgba(255,46,136,0.45)] sm:block sm:w-32"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl">
              <Image
                src={PROFILE_CONFIG.heroAssets.stagePortrait}
                alt="VJ Dolly on stage at TOP-1919"
                fill
                sizes="128px"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                style={{ objectPosition: "50% 62%" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090d]/70 via-transparent to-transparent" />
              <span className="absolute bottom-1.5 left-2 text-[9px] font-semibold tracking-wider text-[#ffd6e9] uppercase">
                Stage ✨
              </span>
            </div>
          </motion.a>
        </motion.div>
      </div>

      {/* Sleek Kinetic Marquee Ticker */}
      <div className="mt-10 overflow-hidden rounded-full border border-[#ffb6d9]/16 bg-[#130e1a]/80 py-2.5 backdrop-blur-md">
        <div className="dolly-marquee-track gap-8 pr-8 text-xs font-semibold tracking-wide text-[#ffd6e9]">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-8 whitespace-nowrap">
              <span>{item}</span>
              <span className="text-[#ff4d94]">•</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
