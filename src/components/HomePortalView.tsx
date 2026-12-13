"use client";

import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Download,
  MessageCircleHeart,
  Sparkles,
  Video,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import type { DriveMomentsPayload } from "@/lib/drive";
import { ClockScheduleModule } from "./ClockScheduleModule";
import { DualLinksHub } from "./DualLinksHub";
import { HeroSection } from "./HeroSection";
import { MomentsGallery } from "./MomentsGallery";
import { usePortal } from "./PortalShell";

interface HomePortalViewProps {
  initialMoments: DriveMomentsPayload;
}

export function HomePortalView({ initialMoments }: HomePortalViewProps) {
  const { lang, dict } = useLanguage();
  const { liveStatus, appDownloads, openSettings } = usePortal();
  const isThai = lang === "th";

  return (
    <>
      {/* 1. Focused Editorial Hero (Emotional Connection First) */}
      <HeroSection liveStatus={liveStatus} />

      {/* 2. Live Thailand Clock & Personal Local Showtime */}
      <ClockScheduleModule isLive={liveStatus.isLive} />

      {/* 3. Curated Official Moments Preview (4 highlights -> full gallery) */}
      <MomentsGallery initialMoments={initialMoments} limit={4} />

      <div className="mx-auto mt-6 flex w-full max-w-6xl justify-center px-4 sm:px-6">
        <Link
          href="/moments"
          className="glass-card-interactive inline-flex items-center gap-2 rounded-full border border-[#ffb6d9]/25 bg-[#16111e]/85 px-6 py-3 text-xs font-semibold text-[#ffd6e9] hover:border-[#ff4d94] hover:bg-[#ff4d94]/16 hover:text-white sm:text-sm"
        >
          <span>
            {isThai
              ? "ดูรูปภาพและคลิปเต้นทั้งหมดของ Dolly"
              : "View All Photos & Dance Reels"}
          </span>
          <ArrowRight className="h-4 w-4 text-[#ff4d94]" />
        </Link>
      </div>

      {/* 4. Intimate 1-on-1 Fan Club Invite (High-Retention Hook) */}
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
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/35 bg-[#ff4d94]/14 px-3 py-1 text-[11px] font-semibold text-[#ffd6e9]">
                <Sparkles className="h-3.5 w-3.5 text-[#ff4d94]" />
                <span>
                  {isThai
                    ? "พื้นที่ส่วนตัวสำหรับแฟนคลับเท่านั้น"
                    : "PRIVATE 1-ON-1 FAN LOUNGE"}
                </span>
              </span>

              <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9] sm:text-3xl">
                {isThai
                  ? "แชทคุยส่วนตัว & วิดีโอคอลกับดอลลี่ แปลภาษาอัตโนมัติ"
                  : "Private Chat & Beauty Video Call with VJ Dolly"}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#cbb6c2]">
                {isThai
                  ? "พิมพ์ภาษาไหนก็ได้ ระบบแปลเป็นภาษาไทยให้ดอลลี่อ่านทันที มีความเป็นส่วนตัว 100% แฟนคลับคนอื่นไม่เห็นแชทของคุณ"
                  : "Write in any of 12 languages — auto-translated to Thai for Dolly in real time. 100% private between you and Dolly."}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row lg:col-span-5 lg:justify-end">
              <Link
                href="/chat"
                className="btn-dolly-primary inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold"
              >
                <MessageCircleHeart className="h-4 w-4" />
                <span>{isThai ? "ทักแชทดอลลี่เลย" : "Start Private Chat"}</span>
              </Link>
              <Link
                href="/chat"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#ffb6d9]/25 bg-[#15111e]/85 px-5 py-3.5 text-sm font-semibold text-[#ffd6e9] hover:border-[#ff4d94] hover:text-white"
              >
                <Video className="h-4 w-4 text-[#ff4d94]" />
                <span>{isThai ? "วิดีโอคอล" : "Video Call"}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Official Links Hub (Personal + TikTok Coins + TOP-1919) */}
      <DualLinksHub liveStatus={liveStatus} />

      {/* 6. Calm, Single-Row App Install & LIVE Alerts Strip */}
      <section className="mx-auto mt-14 w-full max-w-6xl px-4 sm:px-6">
        <div className="glass-dolly flex flex-col items-center justify-between gap-4 rounded-[28px] p-5 text-center sm:flex-row sm:px-7 sm:text-left">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ff4d94]/18 text-[#ff4d94]">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <p className="font-[family-name:var(--font-display)] text-base font-bold text-[#fff5f9] sm:text-lg">
                {isThai
                  ? "ติดตั้งแอป VJ Dolly & รับแจ้งเตือนเมื่อขึ้นไลฟ์"
                  : "Install VJ Dolly App & Never Miss a LIVE"}
              </p>
              <p className="text-xs text-[#b6a3ae]">
                {isThai
                  ? `แฟนคลับติดตั้งแล้ว ${appDownloads.toLocaleString()} เครื่อง • รองรับ iPhone & Android`
                  : `${appDownloads.toLocaleString()} fans installed • Works on iOS & Android`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => openSettings(3)}
              className="btn-dolly-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{dict.nav.installApp}</span>
            </button>
            <a
              href="https://t.me/Family_Dolly_bot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2AABEE]/45 bg-[#2AABEE]/16 px-4 py-2.5 text-xs font-semibold text-[#bae6fd] transition-colors hover:bg-[#2AABEE] hover:text-white"
            >
              <span>✈️ Telegram แจ้งเตือน</span>
            </a>
            <Link
              href="/schedule"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/22 px-4 py-2.5 text-xs font-medium text-[#e5d2dc] hover:border-[#ff4d94] hover:text-white"
            >
              <span>{dict.nav.schedule}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              href="/promo"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/22 px-4 py-2.5 text-xs font-medium text-[#e5d2dc] hover:border-[#ff4d94] hover:text-white"
            >
              <span>{isThai ? "สื่อโปรโมท" : "Promo Kit"}</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
