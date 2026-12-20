"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Clock3, Globe2, Moon, Sun } from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  getLocalScheduleConversion,
  getThailandClockSnapshot,
  getWorldClockMatrix,
  type LocalScheduleConversion,
  type ThailandClockSnapshot,
  type WorldClockCitySnapshot,
} from "@/lib/time";

interface ClockScheduleModuleProps {
  isLive: boolean;
}

export function ClockScheduleModule({ isLive }: ClockScheduleModuleProps) {
  const { lang, dict, locale } = useLanguage();
  const isThai = lang === "th";
  const [clock, setClock] = useState<ThailandClockSnapshot | null>(null);
  const [visitorNow, setVisitorNow] = useState<string>("");
  const [localSchedule, setLocalSchedule] =
    useState<LocalScheduleConversion | null>(null);
  const [worldCities, setWorldCities] = useState<WorldClockCitySnapshot[]>([]);
  const [showAllCities, setShowAllCities] = useState(false);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setClock(getThailandClockSnapshot(now, locale));
      setLocalSchedule(getLocalScheduleConversion(now, locale));
      setWorldCities(getWorldClockMatrix(now, locale));
      setVisitorNow(
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(now)
      );
    };

    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [locale]);

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const visibleCities = showAllCities ? worldCities : worldCities.slice(0, 6);

  return (
    <section
      id="schedule"
      className="mx-auto mt-20 w-full max-w-6xl px-4 sm:mt-28 sm:px-6"
    >
      {/* Clean Editorial Header */}
      <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#d9a679] uppercase">
            REAL-TIME WORLD CLOCK &amp; SHOWTIME
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#faf6f8] sm:text-4xl">
            {isThai
              ? "เวลาประเทศไทย & ตารางเวลาโลกเรียลไทม์"
              : "Live Thailand Clock & Global Showtime"}
          </h2>
        </div>
        <p className="max-w-md text-sm text-[#a699a1]">
          {isThai
            ? "เทียบเวลาไทยกับเวลาประเทศของคุณแบบวินาทีต่อวินาที เพื่อให้แฟนคลับทั่วโลกไม่พลาดทุกรอบไลฟ์"
            : "Live side-by-side Thailand clock, your automatic local timezone, and global city showtimes."}
        </p>
      </div>

      {/* Top Row: Thailand Live Clock vs Visitor's Exact Local Clock & Converted Showtime */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Thailand Standard Time Clock */}
        <div className="editorial-card flex flex-col justify-between rounded-[26px] p-6 sm:p-7 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#d9a679]">
                <Clock3 className="h-4 w-4" />
                <span>{dict.clock.thailandTimeLabel}</span>
              </div>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#e7dde2]">
                🇹🇭 {dict.clock.bangkokZone}
              </span>
            </div>

            <div className="mt-5 flex items-baseline gap-1.5">
              {clock ? (
                <div
                  id="thailand-live-clock"
                  className="tabular-nums font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-[#faf6f8] sm:text-5xl"
                >
                  <span>{clock.hours}</span>
                  <span className="mx-0.5 text-[#e85d8a]">:</span>
                  <span>{clock.minutes}</span>
                  <span className="mx-0.5 text-white/30">:</span>
                  <span className="text-2xl font-semibold text-[#d9a679] sm:text-3xl">
                    {clock.seconds}
                  </span>
                </div>
              ) : (
                <div className="dolly-skeleton h-12 w-48 rounded-xl" />
              )}
            </div>

            <p className="mt-2 text-xs text-[#9b8f96]">
              {clock?.formattedDate ?? "Asia/Bangkok (UTC+7)"}
            </p>
          </div>

          <div className="mt-6 rounded-2xl border border-white/8 bg-white/[0.025] px-4 py-3">
            {isLive || clock?.isWithinRegularWindow ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[#e85d8a]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#e85d8a]" />
                <span>{dict.clock.liveRightNowNote}</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#9b8f96]">
                  {dict.clock.countdownTitle}
                </span>
                {clock && (
                  <span
                    id="next-live-countdown"
                    className="tabular-nums font-[family-name:var(--font-display)] text-sm font-bold text-[#d9a679]"
                  >
                    {pad2(clock.countdown.hours)}
                    {dict.hero.hoursShort} {pad2(clock.countdown.minutes)}
                    {dict.hero.minutesShort} {pad2(clock.countdown.seconds)}
                    {dict.hero.secondsShort}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Visitor Real-Time Clock & Auto-Converted Showtime */}
        <div className="editorial-card flex flex-col justify-between rounded-[26px] p-6 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#d9a679]">
              <CalendarClock className="h-4 w-4" />
              <span>{dict.clock.regularScheduleTitle}</span>
            </div>
            <span className="text-[11px] font-semibold tracking-wider text-[#e85d8a] uppercase">
              {dict.clock.dailyLabel}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Thailand Daily Window */}
            <div className="rounded-2xl border border-white/8 bg-white/[0.025] p-4">
              <p className="text-[11px] font-medium tracking-wider text-[#9b8f96] uppercase">
                🇹🇭 {dict.clock.thailandScheduleLabel}
              </p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold text-[#faf6f8] sm:text-2xl">
                {PROFILE_CONFIG.schedule.displayRange}
              </p>
              <p className="mt-1 text-xs text-[#a699a1]">
                {PROFILE_CONFIG.schedule.timezoneLabel}
              </p>
            </div>

            {/* Visitor Local Clock + Converted Showtime */}
            <div className="rounded-2xl border border-[#d9a679]/28 bg-[#d9a679]/[0.06] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-[#d9a679] uppercase">
                  <Globe2 className="h-3.5 w-3.5" />
                  {dict.clock.yourLocalTimeLabel}
                </p>
                {localSchedule && localSchedule.dayShift !== 0 && (
                  <span className="rounded-full bg-[#e85d8a]/20 px-2 py-0.5 text-[10px] font-semibold text-[#f3c4d5]">
                    {localSchedule.dayShift > 0
                      ? dict.clock.nextDayHint
                      : dict.clock.prevDayHint}
                  </span>
                )}
              </div>

              {localSchedule ? (
                <>
                  <p
                    id="visitor-local-schedule"
                    className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold text-[#faf6f8] sm:text-2xl"
                  >
                    {localSchedule.localStart} – {localSchedule.localEnd}
                  </p>
                  <p className="tabular-nums mt-1 text-xs text-[#c7bcc2]">
                    {isThai ? "เวลาเครื่องคุณตอนนี้:" : "Your clock now:"}{" "}
                    <strong className="text-[#faf6f8]">{visitorNow}</strong> ·{" "}
                    {localSchedule.userTimeZoneShort}
                  </p>
                </>
              ) : (
                <div className="dolly-skeleton mt-2 h-8 w-44 rounded-lg" />
              )}
            </div>
          </div>

          <p className="mt-4 text-xs text-[#8f838a]">
            {isThai
              ? "เวลาอัปเดตอัตโนมัติตามโซนเวลาของแต่ละประเทศทั่วโลก (รองรับ Daylight Saving Time)"
              : "Automatically adjusted for your local timezone and Daylight Saving Time."}
          </p>
        </div>
      </div>

      {/* Live 10-City World Clock Table */}
      <div
        id="world-clock-table"
        className="editorial-card mt-5 overflow-hidden rounded-[26px] p-5 sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-[#d9a679]" />
            <h3 className="text-sm font-bold text-[#faf6f8]">
              {isThai
                ? "ตารางเวลาโลกแบบเรียลไทม์ & เวลาขึ้นไลฟ์แต่ละประเทศ"
                : "Global World Clock & Daily LIVE Time by City"}
            </h3>
          </div>
          {worldCities.length > 6 && (
            <button
              id="world-clock-toggle-btn"
              type="button"
              onClick={() => setShowAllCities((prev) => !prev)}
              className="text-xs font-semibold text-[#d9a679] transition-colors hover:text-white"
            >
              {showAllCities
                ? isThai
                  ? "ย่อตาราง"
                  : "Show Less"
                : isThai
                  ? `ดูครบทั้ง ${worldCities.length} เมืองทั่วโลก`
                  : `View All ${worldCities.length} Cities`}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {visibleCities.map((city) => (
            <div
              key={city.id}
              className={`rounded-2xl border p-3.5 transition-colors ${
                city.isHome
                  ? "border-[#e85d8a]/35 bg-[#e85d8a]/[0.07]"
                  : "border-white/8 bg-white/[0.02]"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-xs font-semibold text-[#faf6f8]">
                  {city.flag} {isThai ? city.cityTh : city.cityEn}
                </span>
                {city.isDaytime ? (
                  <Sun className="h-3.5 w-3.5 shrink-0 text-[#d9a679]" />
                ) : (
                  <Moon className="h-3.5 w-3.5 shrink-0 text-[#9b8f96]" />
                )}
              </div>

              <p className="tabular-nums mt-2 font-[family-name:var(--font-display)] text-lg font-bold text-[#faf6f8]">
                {city.currentTime}
              </p>

              <p className="tabular-nums mt-1 text-[11px] text-[#9b8f96]">
                LIVE:{" "}
                <span className="font-medium text-[#d9a679]">
                  {city.liveWindow}
                </span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
