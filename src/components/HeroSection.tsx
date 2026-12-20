"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  MessageCircleHeart,
  Music2,
  Radio,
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
  }, [
    dict.hero.hoursShort,
    dict.hero.minutesShort,
    dict.hero.secondsShort,
    locale,
  ]);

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

  return (
    <section
      id="top"
      className="relative mx-auto w-full max-w-6xl px-4 pt-26 pb-6 sm:px-6 sm:pt-34"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Editorial Column — Calm, High-Fashion Hierarchy */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="order-2 flex flex-col items-start lg:order-1 lg:col-span-7"
        >
          {/* Minimalist Eyebrow & Live Status Line (Zero noisy biscuit pills) */}
          <div
            id="live-status-banner"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tracking-wide"
          >
            {isLive ? (
              <a
                href={liveCtaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-semibold text-[#e85d8a] transition-opacity hover:opacity-85"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#e85d8a]" />
                <Radio className="h-3.5 w-3.5" />
                <span>
                  {isDollyLive
                    ? dict.hero.liveNowBadge
                    : dict.hero.liveNowRoomBadge}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <>
                <span className="font-semibold tracking-[0.22em] text-[#d9a679] uppercase">
                  {PROFILE_CONFIG.agencyShortName} • THAILAND
                </span>
                <span className="text-white/20">/</span>
                <span className="tabular-nums text-[#a699a1]">
                  {inWindow
                    ? dict.hero.activeWindowNote
                    : `${dict.hero.dailyLiveWindowShort}${countdownText ? ` · ${countdownText}` : ""}`}
                </span>
              </>
            )}
          </div>

          {/* Crisp Editorial Display Title */}
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-5xl leading-[0.95] font-extrabold tracking-[-0.03em] text-[#faf6f8] sm:text-7xl lg:text-[5.25rem]">
            VJ DOLLY
          </h1>

          <p className="mt-3 font-[family-name:var(--font-editorial)] text-lg italic text-[#d9a679] sm:text-xl">
            {isThai
              ? "นุ่มนิ่ม อบอุ่น ยิ้มหวาน — ดาวนำโชคของคุณจากประเทศไทย"
              : "Soft, Curvy & Radiant — Your Thai Lucky Charm"}
          </p>

          {/* Clean Bio */}
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#bdb2b8] sm:text-base">
            {dict.hero.bio}
          </p>

          {/* Clean Direct Action Row (Max 2 main CTAs + subtle music control) */}
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            {isLive ? (
              <a
                id="hero-primary-live-cta"
                href={liveCtaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-dolly-primary inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold"
              >
                <Radio className="h-4 w-4" />
                <span>
                  {isRoomLive && !isDollyLive
                    ? dict.hero.joinRoomLiveCta
                    : dict.hero.joinLiveCta}
                </span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : (
              <a
                id="hero-tiktok-profile-cta"
                href={DOLLY_DIRECT_TIKTOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-dolly-primary inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold"
              >
                <MessageCircleHeart className="h-4 w-4" />
                <span>
                  {isThai
                    ? "ทักคุยกับดอลลี่ใน TikTok (ตอบเอง)"
                    : "DM Dolly on TikTok (Replies Personally)"}
                </span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}

            <Link
              id="hero-video-call-cta"
              href="/call"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/14 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-[#faf6f8] transition-colors hover:border-white/28 hover:bg-white/[0.08]"
            >
              <Video className="h-4 w-4 text-[#e85d8a]" />
              <span>{ui.heroVideoCallCta}</span>
            </Link>

            <button
              id="hero-play-music-cta"
              type="button"
              onClick={() =>
                window.dispatchEvent(new Event(DOLLY_MUSIC_TOGGLE_EVENT))
              }
              className={`inline-flex items-center justify-center gap-2 rounded-full border px-5 py-3.5 text-sm font-medium transition-colors ${
                musicPlaying
                  ? "border-[#e85d8a]/60 bg-[#e85d8a]/15 text-white"
                  : "border-white/10 bg-transparent text-[#c7bcc2] hover:border-white/25 hover:text-white"
              }`}
            >
              <Music2
                className={`h-4 w-4 text-[#d9a679] ${
                  musicPlaying ? "animate-pulse" : ""
                }`}
              />
              <span>
                {musicPlaying
                  ? isThai
                    ? "กำลังเล่นเพลง"
                    : "Playing"
                  : isThai
                    ? "ฟังเพลงดอลลี่"
                    : "Play Music"}
              </span>
            </button>
          </div>

          {/* Minimalist Verified Channels Footer Row */}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/8 pt-5 text-xs text-[#9b8f96]">
            <a
              href={DOLLY_DIRECT_TIKTOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#e7dde2] transition-colors hover:text-[#e85d8a]"
            >
              <span>@{PROFILE_CONFIG.tiktokUsername}</span>
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </a>
            <a
              href={`https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#d9a679] transition-colors hover:text-white"
            >
              <span>@{PROFILE_CONFIG.agencyTiktokUsername}</span>
              <ArrowUpRight className="h-3 w-3 opacity-60" />
            </a>
            <span>{isThai ? "รองรับ 13 ภาษาทั่วโลก" : "13 Global Languages"}</span>
          </div>
        </motion.div>

        {/* Right Full-Bleed Studio Portrait */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="relative order-1 mx-auto w-full max-w-[360px] sm:max-w-[420px] lg:order-2 lg:col-span-5 lg:max-w-none"
        >
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[28px] border border-white/12 bg-[#121016] shadow-[0_32px_80px_-28px_rgba(0,0,0,0.92)]">
            <Image
              src={PROFILE_CONFIG.heroAssets.primaryPortrait}
              alt={`${PROFILE_CONFIG.stageName} (@${PROFILE_CONFIG.tiktokUsername}) official portrait`}
              fill
              priority
              sizes="(max-width: 1024px) 92vw, 460px"
              className="object-cover"
              style={{ objectPosition: "50% 22%" }}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#09080c]/92 via-[#09080c]/30 to-transparent" />

            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3">
              <div>
                <p className="font-[family-name:var(--font-editorial)] text-lg italic text-[#faf6f8]">
                  {PROFILE_CONFIG.displayName}
                </p>
                <p className="text-[11px] tracking-[0.2em] text-[#c7bcc2] uppercase">
                  @{PROFILE_CONFIG.tiktokUsername} · 04:00–08:00 ICT
                </p>
              </div>
              <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[10px] font-medium text-[#d9a679] backdrop-blur-md">
                🌹 Signature Rose
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
