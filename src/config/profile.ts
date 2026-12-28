export interface OfficialLinkItem {
  id: string;
  labelKey:
    | "tiktokLive"
    | "tiktokProfile"
    | "lemon8"
    | "fanSupport"
    | "roomChannel"
    | "roomLive";
  handle: string;
  url: string;
  badgeKey?: "liveSpotlight" | "official" | "dailyUpdates" | "agencyRoom";
  accent: "rose" | "blush" | "obsidian";
}

export interface LocalFallbackMoment {
  id: string;
  src: string;
  alt: string;
  captionKey:
    | "moment1"
    | "moment2"
    | "moment3"
    | "moment4"
    | "moment5"
    | "moment6";
  width: number;
  height: number;
  focalPoint: string;
  tag: "Stage" | "Backstage" | "Selfie" | "Spotlight";
  capturedAt: string;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function withBasePath(path: string): string {
  if (!BASE_PATH || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}

export const PROFILE_CONFIG = {
  displayName: "Dolly",
  stageName: "VJ Dolly",
  monogram: "D.",
  tagline: "Dance VJ Thailand 🇹🇭",
  countryCode: "TH",
  bio: "Hi! I'm Dolly 🇹🇭 Your Warm & Curvy Thai Dance VJ at TOP-1919. Love dancing, spreading good-luck vibes & chatting directly with fans worldwide — DM me on TikTok, I reply personally! 💕",
  tiktokUsername: "naomimouymumu",
  agencyTiktokUsername: "top1919s",
  agencyDisplayName: "@TOP-1919 / top 191",
  agencyShortName: "TOP-1919",
  schedule: {
    timezone: "Asia/Bangkok",
    utcOffsetHours: 7,
    startHour: 4, // 04:00 AM ICT
    startMinute: 0,
    endHour: 8, // 08:00 AM ICT
    endMinute: 0,
    displayRange: "04:00 - 08:00 AM",
    timezoneLabel: "ICT (UTC+7)",
  },
  // Pre-configured with the attached Dolly/ Google Drive Folder ID
  googleDrive: {
    defaultFolderId: "1GOC7n_T56_CdzHnSlfUvsWn5wMXSGpbH",
    revalidateSeconds: 300, // Refresh Drive folder every 5 minutes
  },
  // Optional manual override for LIVE status when TikTok blocks scraping:
  // "auto" | "live_dolly" | "live_room" | "offline"
  liveStatusOverride: "auto" as "auto" | "live_dolly" | "live_room" | "offline",
  heroAssets: {
    primaryPortrait: withBasePath("/moments/dolly-cute-portrait.jpg"),
    stagePortrait: withBasePath("/moments/dolly-02.jpg"),
    editorialPortrait: withBasePath("/moments/dolly-03.jpg"),
    avatar: withBasePath("/moments/dolly-cute-avatar.jpg"),
  },
  personalLinks: [
    {
      id: "dolly-tiktok-live",
      labelKey: "tiktokLive",
      handle: "@naomimouymumu/live",
      url: "https://www.tiktok.com/@naomimouymumu/live",
      badgeKey: "liveSpotlight",
      accent: "rose",
    },
    {
      id: "dolly-tiktok-profile",
      labelKey: "tiktokProfile",
      handle: "@naomimouymumu • DM me directly!",
      url: "https://www.tiktok.com/@naomimouymumu?_r=1&_t=ZS-9CNbhwWcdVJ",
      badgeKey: "official",
      accent: "blush",
    },
    {
      id: "dolly-lemon8",
      labelKey: "lemon8",
      handle: "lemon8-app.com/Dolly",
      url: "https://www.lemon8-app.com/Dolly",
      badgeKey: "dailyUpdates",
      accent: "obsidian",
    },
    {
      id: "dolly-fan-support",
      labelKey: "fanSupport",
      handle: "tiktok.com/coin • Official Recharge",
      url: "https://www.tiktok.com/coin?rc=M923HDJA&rie=",
      badgeKey: "official",
      accent: "blush",
    },
  ] satisfies OfficialLinkItem[],
  agencyLinks: [
    {
      id: "top1919-channel",
      labelKey: "roomChannel",
      handle: "@TOP-1919 / top 191 (@top1919s)",
      url: "https://www.tiktok.com/@top1919s",
      badgeKey: "agencyRoom",
      accent: "blush",
    },
    {
      id: "top1919-live",
      labelKey: "roomLive",
      handle: "@top1919s/live",
      url: "https://www.tiktok.com/@top1919s/live",
      accent: "rose",
    },
  ] satisfies OfficialLinkItem[],
  // Bundled authentic VJ Dolly photos from Google Drive folder (used instantly in dev or if Drive API credentials aren't configured yet)
  fallbackMoments: [
    {
      id: "local-dolly-05",
      src: withBasePath("/moments/dolly-05.jpg"),
      alt: "VJ Dolly winking with a cheek heart pose in cream halter dress",
      captionKey: "moment1",
      width: 1080,
      height: 1440,
      focalPoint: "50% 24%",
      tag: "Spotlight",
      capturedAt: "2026-12-13",
    },
    {
      id: "local-dolly-02",
      src: withBasePath("/moments/dolly-02.jpg"),
      alt: "VJ Dolly on stage in crimson top and flowing black dance skirt",
      captionKey: "moment2",
      width: 1072,
      height: 1898,
      focalPoint: "50% 62%",
      tag: "Stage",
      capturedAt: "2026-12-13",
    },
    {
      id: "local-dolly-03",
      src: withBasePath("/moments/dolly-03.jpg"),
      alt: "VJ Dolly stage look in black ribbon dress with pearl hairpiece",
      captionKey: "moment3",
      width: 801,
      height: 1347,
      focalPoint: "50% 58%",
      tag: "Stage",
      capturedAt: "2026-12-13",
    },
    {
      id: "local-dolly-04",
      src: withBasePath("/moments/dolly-04.webp"),
      alt: "VJ Dolly close-up glow selfie under pink dance stage lighting",
      captionKey: "moment4",
      width: 1080,
      height: 1920,
      focalPoint: "50% 22%",
      tag: "Backstage",
      capturedAt: "2026-12-13",
    },
    {
      id: "local-dolly-06",
      src: withBasePath("/moments/dolly-06.jpg"),
      alt: "VJ Dolly giving a peace sign and cute wink backstage",
      captionKey: "moment5",
      width: 1080,
      height: 1920,
      focalPoint: "50% 22%",
      tag: "Backstage",
      capturedAt: "2026-12-13",
    },
    {
      id: "local-dolly-01",
      src: withBasePath("/moments/dolly-01.jpg"),
      alt: "VJ Dolly playful sparkle selfie between rehearsals",
      captionKey: "moment6",
      width: 959,
      height: 1705,
      focalPoint: "50% 25%",
      tag: "Selfie",
      capturedAt: "2026-12-13",
    },
  ] satisfies LocalFallbackMoment[],
} as const;
