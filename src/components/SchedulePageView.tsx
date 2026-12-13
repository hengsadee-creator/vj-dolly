"use client";

import { useMemo } from "react";
import { Globe2 } from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import { ClockScheduleModule } from "./ClockScheduleModule";
import { usePortal } from "./PortalShell";
import { PwaInstallAlertHub } from "./PwaInstallAlertHub";

const WORLD_CITIES = [
  { city: "Bangkok / Vientiane / Hanoi / Jakarta", flag: "🇹🇭", tz: "Asia/Bangkok" },
  { city: "Singapore / Kuala Lumpur / Manila / Taipei / Beijing", flag: "🇸🇬", tz: "Asia/Singapore" },
  { city: "Tokyo / Seoul", flag: "🇯🇵", tz: "Asia/Tokyo" },
  { city: "Sydney", flag: "🇦🇺", tz: "Australia/Sydney" },
  { city: "London", flag: "🇬🇧", tz: "Europe/London" },
  { city: "Madrid / Paris", flag: "🇪🇸", tz: "Europe/Madrid" },
  { city: "New York", flag: "🇺🇸", tz: "America/New_York" },
  { city: "Los Angeles", flag: "🇺🇸", tz: "America/Los_Angeles" },
];

export function SchedulePageView() {
  const { locale, pages, dict } = useLanguage();
  const { liveStatus } = usePortal();

  const cityRows = useMemo(() => {
    const now = new Date();
    const ictOffsetMs = PROFILE_CONFIG.schedule.utcOffsetHours * 3600 * 1000;
    const ictNow = new Date(now.getTime() + ictOffsetMs);
    const y = ictNow.getUTCFullYear();
    const m = ictNow.getUTCMonth();
    const d = ictNow.getUTCDate();

    const startDate = new Date(
      Date.UTC(y, m, d, PROFILE_CONFIG.schedule.startHour, 0, 0) - ictOffsetMs
    );
    const endDate = new Date(
      Date.UTC(y, m, d, PROFILE_CONFIG.schedule.endHour, 0, 0) - ictOffsetMs
    );

    return WORLD_CITIES.map((entry) => {
      const fmt = new Intl.DateTimeFormat(locale, {
        timeZone: entry.tz,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      const tzShort =
        new Intl.DateTimeFormat("en-US", {
          timeZone: entry.tz,
          timeZoneName: "short",
        })
          .formatToParts(startDate)
          .find((p) => p.type === "timeZoneName")?.value ?? "";

      return {
        ...entry,
        window: `${fmt.format(startDate)} – ${fmt.format(endDate)}`,
        tzShort,
      };
    });
  }, [locale]);

  return (
    <div className="pt-20 pb-8 sm:pt-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ff4d94] uppercase">
          {dict.clock.regularScheduleTitle}
        </p>
        <h1 className="mt-1.5 font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-tight text-[#fff5f9] sm:text-5xl">
          {pages.worldClockTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#b6a3ae]">
          {pages.worldClockSubtitle}
        </p>
      </div>

      <ClockScheduleModule isLive={liveStatus.isLive} />

      {/* Global City Showtime Table */}
      <section className="mx-auto mt-10 w-full max-w-6xl px-4 sm:px-6">
        <div className="glass-dolly rounded-[30px] p-5 sm:p-7">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-[#ffb6d9]">
            <Globe2 className="h-4 w-4 text-[#ff4d94]" />
            <span>{pages.worldClockTitle}</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {cityRows.map((row) => (
              <div
                key={row.city}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#ffb6d9]/12 bg-[#120f18]/80 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="text-lg leading-none" aria-hidden="true">
                    {row.flag}
                  </span>
                  <span className="truncate text-xs font-medium text-[#e4d2dc] sm:text-sm">
                    {row.city}
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular-nums font-[family-name:var(--font-display)] text-xs font-bold text-[#fff5f9] sm:text-sm">
                    {row.window}
                  </p>
                  <p className="text-[10px] text-[#ffb6d9]/80">{row.tzShort}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PwaInstallAlertHub />
    </div>
  );
}
