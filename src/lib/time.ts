import { PROFILE_CONFIG } from "@/config/profile";

export interface ThailandClockSnapshot {
  time24: string; // HH:mm:ss
  hours: string;
  minutes: string;
  seconds: string;
  formattedDate: string;
  isWithinRegularWindow: boolean;
  countdown: {
    hours: number;
    minutes: number;
    seconds: number;
    totalSeconds: number;
  };
}

export interface LocalScheduleConversion {
  userTimeZone: string;
  userTimeZoneShort: string;
  localStart: string;
  localEnd: string;
  isSameAsThailand: boolean;
  dayShift: -1 | 0 | 1;
}

const THAILAND_OFFSET_MS = PROFILE_CONFIG.schedule.utcOffsetHours * 60 * 60 * 1000;

/**
 * Returns live Thailand Standard Time (ICT / UTC+7) parts, formatted date,
 * whether we are inside 04:00–08:00 AM ICT, and countdown to next 04:00 AM ICT.
 */
export function getThailandClockSnapshot(
  now: Date,
  locale: string
): ThailandClockSnapshot {
  // Shift UTC timestamp by +7 hours to compute ICT wall-clock components deterministically
  const ictShifted = new Date(now.getTime() + THAILAND_OFFSET_MS);
  const ictHour = ictShifted.getUTCHours();
  const ictMinute = ictShifted.getUTCMinutes();
  const ictSecond = ictShifted.getUTCSeconds();

  const hours = String(ictHour).padStart(2, "0");
  const minutes = String(ictMinute).padStart(2, "0");
  const seconds = String(ictSecond).padStart(2, "0");

  const formattedDate = new Intl.DateTimeFormat(locale, {
    timeZone: PROFILE_CONFIG.schedule.timezone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(now);

  const startHour = PROFILE_CONFIG.schedule.startHour;
  const endHour = PROFILE_CONFIG.schedule.endHour;

  const currentSecondsOfDay = ictHour * 3600 + ictMinute * 60 + ictSecond;
  const startSecondsOfDay = startHour * 3600;
  const endSecondsOfDay = endHour * 3600;

  const isWithinRegularWindow =
    currentSecondsOfDay >= startSecondsOfDay &&
    currentSecondsOfDay < endSecondsOfDay;

  let secondsUntilNextStart = startSecondsOfDay - currentSecondsOfDay;
  if (secondsUntilNextStart <= 0) {
    secondsUntilNextStart += 24 * 3600;
  }

  const cdHours = Math.floor(secondsUntilNextStart / 3600);
  const cdMinutes = Math.floor((secondsUntilNextStart % 3600) / 60);
  const cdSeconds = secondsUntilNextStart % 60;

  return {
    time24: `${hours}:${minutes}:${seconds}`,
    hours,
    minutes,
    seconds,
    formattedDate,
    isWithinRegularWindow,
    countdown: {
      hours: cdHours,
      minutes: cdMinutes,
      seconds: cdSeconds,
      totalSeconds: secondsUntilNextStart,
    },
  };
}

/**
 * Converts Dolly's regular Thailand live schedule (04:00 - 08:00 AM ICT)
 * into the visitor's own local timezone with accurate day-shift detection.
 */
export function getLocalScheduleConversion(
  now: Date,
  locale: string
): LocalScheduleConversion {
  const resolved = Intl.DateTimeFormat().resolvedOptions();
  const userTimeZone = resolved.timeZone || "UTC";

  // Build exact UTC instants for today's 04:00 AM ICT and 08:00 AM ICT
  const ictShifted = new Date(now.getTime() + THAILAND_OFFSET_MS);
  const ictYear = ictShifted.getUTCFullYear();
  const ictMonth = ictShifted.getUTCMonth();
  const ictDay = ictShifted.getUTCDate();

  const startUtcMs =
    Date.UTC(
      ictYear,
      ictMonth,
      ictDay,
      PROFILE_CONFIG.schedule.startHour,
      PROFILE_CONFIG.schedule.startMinute,
      0
    ) - THAILAND_OFFSET_MS;

  const endUtcMs =
    Date.UTC(
      ictYear,
      ictMonth,
      ictDay,
      PROFILE_CONFIG.schedule.endHour,
      PROFILE_CONFIG.schedule.endMinute,
      0
    ) - THAILAND_OFFSET_MS;

  const startDate = new Date(startUtcMs);
  const endDate = new Date(endUtcMs);

  const timeFormatter = new Intl.DateTimeFormat(locale, {
    timeZone: userTimeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const tzParts = new Intl.DateTimeFormat("en-US", {
    timeZone: userTimeZone,
    timeZoneName: "short",
  }).formatToParts(startDate);
  const userTimeZoneShort =
    tzParts.find((p) => p.type === "timeZoneName")?.value ?? userTimeZone;

  // Compare Thailand calendar day vs visitor local calendar day at start instant
  const localDayNum = Number(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: userTimeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .format(startDate)
      .replaceAll("-", "")
  );

  const ictDayNum = Number(
    `${ictYear}${String(ictMonth + 1).padStart(2, "0")}${String(ictDay).padStart(2, "0")}`
  );

  let dayShift: -1 | 0 | 1 = 0;
  if (localDayNum > ictDayNum) dayShift = 1;
  else if (localDayNum < ictDayNum) dayShift = -1;

  // Check if visitor's UTC offset matches ICT (+7h = -420 minutes from getTimezoneOffset)
  const isSameAsThailand =
    userTimeZone === "Asia/Bangkok" ||
    userTimeZone === "Asia/Ho_Chi_Minh" ||
    userTimeZone === "Asia/Jakarta" ||
    startDate.getTimezoneOffset() === -420;

  return {
    userTimeZone,
    userTimeZoneShort,
    localStart: timeFormatter.format(startDate),
    localEnd: timeFormatter.format(endDate),
    isSameAsThailand,
    dayShift,
  };
}
