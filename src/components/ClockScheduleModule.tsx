"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CalendarClock, Clock3, Globe2, Sparkles } from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  getLocalScheduleConversion,
  getThailandClockSnapshot,
  type LocalScheduleConversion,
  type ThailandClockSnapshot,
} from "@/lib/time";

interface ClockScheduleModuleProps {
  isLive: boolean;
}

export function ClockScheduleModule({ isLive }: ClockScheduleModuleProps) {
  const { dict, locale } = useLanguage();
  const [clock, setClock] = useState<ThailandClockSnapshot | null>(null);
  const [localSchedule, setLocalSchedule] =
    useState<LocalScheduleConversion | null>(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setClock(getThailandClockSnapshot(now, locale));
      setLocalSchedule(getLocalScheduleConversion(now, locale));
    };

    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [locale]);

  const pad2 = (n: number) => String(n).padStart(2, "0");

  return (
    <motion.section
      id="schedule"
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto mt-10 w-full max-w-6xl px-4 sm:mt-14 sm:px-6"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Live Thailand Standard Time Clock */}
        <div className="glass-dolly relative overflow-hidden rounded-[28px] p-5 sm:p-7 lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full opacity-25 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(255, 77, 148, 0.75) 0%, transparent 70%)",
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ffb6d9]">
              <Clock3 className="h-4 w-4 text-[#ff4d94]" />
              <span>{dict.clock.thailandTimeLabel}</span>
            </div>
            <span className="rounded-full border border-[#ffb6d9]/18 bg-[#ff4d94]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#ffd6e9]">
              🇹🇭 {dict.clock.bangkokZone}
            </span>
          </div>

          {/* Ticking Digital Clock */}
          <div className="mt-5 flex items-baseline gap-1.5">
            {clock ? (
              <div
                id="thailand-live-clock"
                className="tabular-nums font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-[#fff5f9] sm:text-5xl"
              >
                <span>{clock.hours}</span>
                <span className="mx-0.5 animate-pulse text-[#ff4d94]">:</span>
                <span>{clock.minutes}</span>
                <span className="mx-0.5 text-[#ffb6d9]/60">:</span>
                <span className="text-2xl font-semibold text-[#ffb6d9] sm:text-3xl">
                  {clock.seconds}
                </span>
              </div>
            ) : (
              <div className="h-12 w-48 animate-pulse rounded-xl bg-[#ff4d94]/10" />
            )}
          </div>

          <p className="mt-2 text-sm text-[#b6a3ae]">
            {clock?.formattedDate ?? "Asia/Bangkok (UTC+7)"}
          </p>

          {/* Countdown Strip */}
          <div className="mt-5 rounded-2xl border border-[#ffb6d9]/12 bg-[#0e0c13]/75 px-4 py-3">
            {isLive || clock?.isWithinRegularWindow ? (
              <div className="flex items-center gap-2 text-xs font-medium text-[#ffb6d9]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff4d94] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff4d94]" />
                </span>
                <span>{dict.clock.liveRightNowNote}</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#a5919d]">
                  {dict.clock.countdownTitle}
                </span>
                {clock && (
                  <span
                    id="next-live-countdown"
                    className="tabular-nums font-[family-name:var(--font-display)] text-sm font-bold text-[#ffb6d9]"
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

        {/* Smart Regular Schedule + Visitor Auto-Local Converter */}
        <div className="glass-dolly relative overflow-hidden rounded-[28px] p-5 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#ffb6d9]">
              <CalendarClock className="h-4 w-4 text-[#ff4d94]" />
              <span>{dict.clock.regularScheduleTitle}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/30 bg-[#ff4d94]/14 px-3 py-0.5 text-[11px] font-semibold text-[#ffd6e9]">
              <Sparkles className="h-3 w-3 text-[#ff4d94]" />
              {dict.clock.dailyLabel}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Thailand Regular Time */}
            <div className="rounded-2xl border border-[#ffb6d9]/14 bg-[#120f18]/80 p-4">
              <p className="text-[11px] font-medium tracking-wider text-[#a5919d] uppercase">
                🇹🇭 {dict.clock.thailandScheduleLabel}
              </p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[#fff5f9] sm:text-2xl">
                {PROFILE_CONFIG.schedule.displayRange}
              </p>
              <p className="mt-1 text-xs text-[#ffb6d9]/80">
                {PROFILE_CONFIG.schedule.timezoneLabel}
              </p>
            </div>

            {/* Auto-Converted Visitor Local Time */}
            <div className="relative overflow-hidden rounded-2xl border border-[#ff4d94]/32 bg-gradient-to-br from-[#ff4d94]/14 via-[#17121e]/85 to-[#120f18]/90 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-[#ffb6d9] uppercase">
                  <Globe2 className="h-3.5 w-3.5 text-[#ff4d94]" />
                  {dict.clock.yourLocalTimeLabel}
                </p>
                {localSchedule && localSchedule.dayShift !== 0 && (
                  <span className="rounded-full bg-[#ff4d94]/25 px-2 py-0.5 text-[10px] font-semibold text-[#ffd6e9]">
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
                    className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[#fff5f9] sm:text-2xl"
                  >
                    {localSchedule.localStart} – {localSchedule.localEnd}
                  </p>
                  <p className="mt-1 text-xs text-[#d9c0cd]">
                    {localSchedule.isSameAsThailand
                      ? `${localSchedule.userTimeZoneShort} • ${dict.clock.sameTimezoneNote}`
                      : `${localSchedule.userTimeZoneShort} (${localSchedule.userTimeZone.replaceAll("_", " ")})`}
                  </p>
                </>
              ) : (
                <div className="mt-2 h-8 w-44 animate-pulse rounded-lg bg-[#ff4d94]/15" />
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
