"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ExternalLink,
  Pin,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  DEFAULT_TIKTOK_FEED,
  type TikTokFeedItem,
  type TikTokWeeklyFeedDoc,
} from "@/lib/tiktok-feed-types";

const DOLLY_DIRECT_TIKTOK_URL =
  "https://www.tiktok.com/@naomimouymumu?_r=1&_t=ZS-9CNbhwWcdVJ";

export function TikTokChannelShowcase() {
  const { lang } = useLanguage();
  const isThai = lang === "th";
  const [feed, setFeed] = useState<TikTokWeeklyFeedDoc>(DEFAULT_TIKTOK_FEED);
  const [activeClip, setActiveClip] = useState<TikTokFeedItem | null>(null);

  useEffect(() => {
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    if (isStaticExport && !apiBase) return;

    let active = true;
    void fetch(`${apiBase}/api/tiktok-feed`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: TikTokWeeklyFeedDoc | null) => {
        if (!active || !data?.items?.length) return;
        setFeed(data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="tiktok-channel"
      className="mx-auto mt-20 w-full max-w-6xl px-4 sm:mt-28 sm:px-6"
    >
      {/* Clean Editorial Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#d9a679] uppercase">
              TIKTOK CHANNEL SPOTLIGHT • WEEKLY DROP
            </p>
            <span className="text-[11px] text-[#9b8f96]">
              @{PROFILE_CONFIG.tiktokUsername}
            </span>
          </div>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#faf6f8] sm:text-4xl">
            {isThai
              ? "อัปเดตล่าสุดจากหน้าช่อง TikTok ดอลลี่"
              : "Latest from Dolly's TikTok Channel"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#a699a1]">
            {isThai
              ? feed.weeklyNote
              : "Weekly featured dance clips, pinned videos, and direct TikTok links — tap any video to watch or jump straight to TikTok to like & chat."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            id="tiktok-showcase-follow-btn"
            href={DOLLY_DIRECT_TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            <span>
              {isThai ? "เปิดหน้าช่อง @naomimouymumu" : "Open @naomimouymumu"}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={`https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-[#e7dde2] transition-colors hover:border-white/28 hover:text-white"
          >
            <span>@{PROFILE_CONFIG.agencyTiktokUsername}</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
          </a>
        </div>
      </div>

      {/* TikTok Video Cards Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {feed.items.slice(0, 6).map((item) => (
          <article
            key={item.id}
            className="editorial-card group flex flex-col overflow-hidden rounded-[24px] transition-all duration-300 hover:border-white/22"
          >
            <button
              type="button"
              onClick={() => setActiveClip(item)}
              className="relative aspect-[9/12] w-full overflow-hidden bg-[#0a090d] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e85d8a]"
            >
              <Image
                src={item.thumbnail}
                alt={item.title}
                fill
                unoptimized={item.thumbnail.startsWith("http")}
                sizes="(max-width: 768px) 94vw, 360px"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                style={{ objectPosition: "50% 24%" }}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

              {item.pinned && (
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-[#d9a679] backdrop-blur-md">
                  <Pin className="h-3 w-3" />
                  <span>{isThai ? "ปักหมุดประจำสัปดาห์" : "Pinned"}</span>
                </span>
              )}

              <span className="pointer-events-none absolute top-1/2 left-1/2 flex h-13 w-13 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white backdrop-blur-md transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#e85d8a]">
                <Play className="ml-0.5 h-5.5 w-5.5 fill-white" />
              </span>

              <div className="absolute inset-x-4 bottom-4">
                <p className="text-[11px] font-medium text-[#d9a679]">
                  {item.authorHandle} · {item.addedAt}
                </p>
                <p className="mt-1 line-clamp-2 text-sm font-semibold text-[#faf6f8]">
                  {item.title}
                </p>
              </div>
            </button>

            <div className="flex items-center justify-between gap-2 border-t border-white/8 px-4 py-3">
              <button
                type="button"
                onClick={() => setActiveClip(item)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e7dde2] transition-colors hover:text-[#e85d8a]"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{isThai ? "เล่นคลิปที่นี่" : "Watch Here"}</span>
              </button>

              <a
                href={item.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#d9a679] transition-colors hover:text-white"
              >
                <span>{isThai ? "กดใจบน TikTok" : "Like on TikTok"}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </article>
        ))}

        {/* Quick Link Card to Full TikTok Profile when < 3 clips */}
        {feed.items.length < 3 && (
          <a
            href={DOLLY_DIRECT_TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-card group flex flex-col items-center justify-center rounded-[24px] p-8 text-center transition-colors hover:border-white/24"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/14 bg-white/[0.04] text-[#d9a679] transition-transform group-hover:scale-105">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-bold text-[#faf6f8]">
              {isThai
                ? "ดูคลิปทั้งหมดบน TikTok"
                : "Explore All Clips on TikTok"}
            </h3>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#a699a1]">
              {isThai
                ? "อัปเดตคลิปเต้นใหม่ๆ และไลฟ์สดทุกสัปดาห์ กดติดตาม @naomimouymumu แล้วทักแชทคุยกันได้เลย"
                : "Follow @naomimouymumu for weekly dance videos, daily LIVE rooms, and personal replies in DM."}
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#faf6f8] px-5 py-2 text-xs font-bold text-[#09080c]">
              <span>@naomimouymumu</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </a>
        )}
      </div>

      {/* Inline Video Player Modal (Plays Local MP4 or Embedded TikTok Player) */}
      <AnimatePresence>
        {activeClip && (
          <motion.div
            id="tiktok-clip-modal"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveClip(null)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07060a]/94 p-4 backdrop-blur-2xl"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-md flex-col items-center gap-3"
            >
              <div className="flex w-full items-center justify-between gap-3">
                <p className="truncate text-xs font-semibold text-[#faf6f8]">
                  {activeClip.title}
                </p>
                <button
                  type="button"
                  aria-label="Close video"
                  onClick={() => setActiveClip(null)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative aspect-[9/16] h-[72vh] max-w-full overflow-hidden rounded-[22px] border border-white/15 bg-black shadow-2xl">
                {activeClip.localVideoSrc ? (
                  <video
                    key={activeClip.id}
                    src={activeClip.localVideoSrc}
                    poster={activeClip.thumbnail}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : activeClip.embedUrl ? (
                  <iframe
                    key={activeClip.id}
                    src={activeClip.embedUrl}
                    title={activeClip.title}
                    allow="encrypted-media; fullscreen"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                    <Image
                      src={activeClip.thumbnail}
                      alt={activeClip.title}
                      width={220}
                      height={300}
                      unoptimized={activeClip.thumbnail.startsWith("http")}
                      className="rounded-2xl object-cover"
                    />
                    <a
                      href={activeClip.tiktokUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold"
                    >
                      <span>{isThai ? "เปิดดูใน TikTok" : "Watch on TikTok"}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>

              <a
                href={activeClip.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-[#faf6f8] hover:bg-white/12"
              >
                <span>
                  {isThai
                    ? "ไปกดไลก์ & คอมเมนต์บน TikTok"
                    : "Like & Comment on TikTok"}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
