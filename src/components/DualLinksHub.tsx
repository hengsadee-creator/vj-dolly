"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  Coins,
  Radio,
  Sparkles,
  Tv,
  UserRound,
} from "lucide-react";
import { PROFILE_CONFIG, type OfficialLinkItem } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import type { LiveStatusResponse } from "@/lib/tiktok-live";

interface DualLinksHubProps {
  liveStatus: LiveStatusResponse | null;
}

function getLinkIcon(labelKey: OfficialLinkItem["labelKey"]) {
  switch (labelKey) {
    case "tiktokLive":
      return Radio;
    case "tiktokProfile":
      return UserRound;
    case "lemon8":
      return Sparkles;
    case "fanSupport":
      return Coins;
    case "roomChannel":
      return Building2;
    case "roomLive":
      return Tv;
  }
}

export function DualLinksHub({ liveStatus }: DualLinksHubProps) {
  const { lang, dict } = useLanguage();
  const ui = getPortalUiCopy(lang);
  const isDollyLive = Boolean(liveStatus?.dolly.isLive);
  const isRoomLive = Boolean(liveStatus?.room.isLive);

  return (
    <section
      id="links"
      className="mx-auto mt-20 w-full max-w-6xl px-4 sm:mt-28 sm:px-6"
    >
      {/* Editorial Section Header */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.55 }}
        className="mb-8 flex flex-col gap-2 sm:mb-10 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ff4d94] uppercase">
            {dict.links.sectionEyebrow}
          </p>
          <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#fff5f9] sm:text-4xl">
            {dict.links.sectionTitle}
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#b6a3ae]">
          {dict.links.sectionSubtitle}
        </p>
      </motion.div>

      {/* Asymmetrical Dual-Hub Grid (7/5 split on desktop) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* HUB 1: VJ DOLLY PERSONAL SPOTLIGHT */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="glass-dolly relative overflow-hidden rounded-[32px] p-5 sm:p-7 lg:col-span-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-16 h-56 w-56 rounded-full opacity-30 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(255, 77, 148, 0.72) 0%, transparent 70%)",
            }}
          />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-[#ff4d94]/60">
                <Image
                  src={PROFILE_CONFIG.heroAssets.avatar}
                  alt={PROFILE_CONFIG.stageName}
                  fill
                  sizes="48px"
                  className="object-cover object-top"
                />
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-[0.24em] text-[#ffb6d9] uppercase">
                  {dict.links.personalHubTag}
                </p>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fff5f9] sm:text-2xl">
                  {dict.links.personalHubTitle}
                </h3>
              </div>
            </div>
            <span className="hidden rounded-full border border-[#ff4d94]/35 bg-[#ff4d94]/14 px-3 py-1 text-xs font-medium text-[#ffd6e9] sm:inline-flex">
              @{PROFILE_CONFIG.tiktokUsername}
            </span>
          </div>

          <p className="relative mt-3 text-sm text-[#c4b0bc]">
            {dict.links.personalHubDesc}
          </p>

          {/* Personal Links Stack — Hide Join LIVE Room when Dolly is offline */}
          <div className="relative mt-5 flex flex-col gap-3">
            {PROFILE_CONFIG.personalLinks
              .filter((item) => item.labelKey !== "tiktokLive" || isDollyLive)
              .map((item) => {
                const Icon = getLinkIcon(item.labelKey);
                const copy = dict.links.items[item.labelKey];
                const isSpotlightLive = item.labelKey === "tiktokLive";

                return (
                  <a
                    key={item.id}
                    id={`link-${item.id}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all duration-200 ${
                      isSpotlightLive
                        ? "border-[#ff4d94]/60 bg-gradient-to-r from-[#ff4d94]/28 via-[#ff2e88]/18 to-[#16111d]/85 hover:border-[#ff4d94] hover:shadow-[0_14px_34px_-14px_rgba(255,46,136,0.75)]"
                        : "border-[#ffb6d9]/14 bg-[#120f18]/75 hover:border-[#ff4d94]/45 hover:bg-[#ff4d94]/10"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
                          isSpotlightLive
                            ? "border-[#ffd6e9]/35 bg-[#ff4d94] text-white shadow-[0_8px_22px_-6px_rgba(255,46,136,0.85)]"
                            : "border-[#ffb6d9]/18 bg-[#ff4d94]/12 text-[#ffb6d9] group-hover:border-[#ff4d94]/40 group-hover:text-[#fff5f9]"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[#fff5f9] sm:text-base">
                            {isSpotlightLive ? `🔴 LIVE NOW — ${copy.title}` : copy.title}
                          </span>
                          {isSpotlightLive && isDollyLive ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#ff2e88] px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-white" />
                              LIVE
                            </span>
                          ) : (
                            item.badgeKey && (
                              <span className="rounded-full border border-[#ffb6d9]/22 bg-[#ff4d94]/14 px-2 py-0.5 text-[10px] font-medium text-[#ffd6e9]">
                                {dict.links.badges[item.badgeKey]}
                              </span>
                            )
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#b6a3ae]">
                          {copy.subtitle}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#ff8dbd]/85">
                          {item.handle}
                        </p>
                      </div>
                    </div>

                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#ffb6d9]/18 bg-[#191422]/80 text-[#ffd6e9] transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-[#ff4d94]/60 group-hover:bg-[#ff4d94] group-hover:text-white">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </a>
                );
              })}
          </div>
        </motion.div>

        {/* HUB 2: AGENCY / ROOM TOP-1919 / top 191 */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="relative flex flex-col justify-between overflow-hidden rounded-[32px] border border-[#ffb6d9]/18 bg-gradient-to-b from-[#17121e]/92 via-[#110e16]/95 to-[#0b0a0f]/95 p-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] sm:p-7 lg:col-span-5"
        >
          <div>
            {/* Mini editorial banner featuring Dolly stage look */}
            <div className="relative mb-5 h-40 w-full overflow-hidden rounded-2xl border border-[#ffb6d9]/18">
              <Image
                src={PROFILE_CONFIG.heroAssets.editorialPortrait}
                alt="VJ Dolly at TOP-1919 Dance Stage"
                fill
                sizes="(max-width: 1024px) 92vw, 420px"
                className="object-cover"
                style={{ objectPosition: "50% 44%" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d0a12] via-[#0d0a12]/45 to-transparent" />
              <span className="absolute top-3 right-3 rounded-full border border-[#ffd6e9]/30 bg-[#09090d]/70 px-2.5 py-1 font-mono text-[11px] font-medium text-[#ffd6e9] backdrop-blur-md">
                @{PROFILE_CONFIG.agencyTiktokUsername}
              </span>
              <div className="absolute bottom-3 left-3.5 right-3.5">
                <p className="text-[10px] font-semibold tracking-[0.24em] text-[#ffb6d9] uppercase">
                  {dict.links.agencyHubTag}
                </p>
                <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-xl font-extrabold tracking-tight text-[#fff5f9] sm:text-2xl">
                  {dict.links.agencyHubTitle}
                </h3>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#baa6b2]">
              {dict.links.agencyHubDesc}
            </p>

            {/* Agency Links Stack — Hide Room LIVE button when TOP-1919 is offline */}
            <div className="mt-5 flex flex-col gap-3">
              {PROFILE_CONFIG.agencyLinks
                .filter((item) => item.labelKey !== "roomLive" || isRoomLive)
                .map((item) => {
                  const Icon = getLinkIcon(item.labelKey);
                  const copy = dict.links.items[item.labelKey];
                  const isRoomLiveBtn = item.labelKey === "roomLive";

                  return (
                    <a
                      key={item.id}
                      id={`link-${item.id}`}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 transition-all duration-200 ${
                        isRoomLiveBtn
                          ? "border-[#ff4d94]/60 bg-gradient-to-r from-[#ff4d94]/25 to-[#15111c]/85 hover:border-[#ff4d94]"
                          : "border-[#ffb6d9]/15 bg-[#15111c]/85 hover:border-[#ff4d94]/50 hover:bg-[#ff4d94]/10"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#ffb6d9]/20 bg-[#ff4d94]/12 text-[#ffb6d9] group-hover:bg-[#ff4d94] group-hover:text-white">
                          <Icon className="h-4.5 w-4.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-[#fff5f9]">
                              {isRoomLiveBtn ? `🔴 LIVE NOW — ${copy.title}` : copy.title}
                            </span>
                            {isRoomLiveBtn && isRoomLive && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#ff2e88] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                LIVE
                              </span>
                            )}
                          </div>
                        <p className="mt-0.5 truncate text-xs text-[#a994a0]">
                          {copy.subtitle}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#ffb6d9]/80">
                          {item.handle}
                        </p>
                      </div>
                    </div>

                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#ffb6d9] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#fff5f9]" />
                  </a>
                );
              })}

              {/* Official Telegram LIVE Alert Bot (@Family_Dolly_bot) */}
              <a
                id="link-telegram-live-bot"
                href="https://t.me/Family_Dolly_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[#2AABEE]/40 bg-[#2AABEE]/12 p-4 transition-all duration-200 hover:border-[#2AABEE] hover:bg-[#2AABEE]/22"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2AABEE]/25 text-lg">
                    ✈️
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-[#fff5f9]">
                        {ui.telegramTitle}
                      </span>
                      <span className="rounded-full bg-[#2AABEE]/25 px-2 py-0.5 text-[10px] font-bold text-[#7dd3fc]">
                        {ui.telegramBadge}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#bae6fd]/90">
                      {ui.telegramDesc}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-[#7dd3fc]">
                      @Family_Dolly_bot
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#7dd3fc] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
              </a>
            </div>
          </div>

          {/* Editorial Agency Stamp Footer */}
          <div className="mt-6 flex items-center justify-between border-t border-[#ffb6d9]/12 pt-4 text-[11px] text-[#9b8693]">
            <span>{PROFILE_CONFIG.agencyDisplayName}</span>
            <span className="font-[family-name:var(--font-editorial)] italic text-[#ffb6d9]">
              Thailand Dance VJ Room
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
