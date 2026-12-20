import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { DOLLY_FLOW_MUSIC_URL } from "@/lib/audio";

export interface TikTokFeedItem {
  id: string;
  title: string;
  tiktokUrl: string;
  thumbnail: string;
  embedUrl?: string;
  localVideoSrc?: string;
  authorHandle: string;
  pinned?: boolean;
  addedAt: string;
  category?: "dance" | "song" | "highlight";
}

export interface TikTokWeeklyFeedDoc {
  updatedAt: string;
  weeklyNote: string;
  pinnedSongTitle: string;
  pinnedSongUrl: string;
  items: TikTokFeedItem[];
}

export const DEFAULT_TIKTOK_FEED: TikTokWeeklyFeedDoc = {
  updatedAt: "2026-12-20T12:00:00.000Z",
  weeklyNote:
    "อัปเดตคลิปและไฮไลต์จากช่อง @naomimouymumu & @top1919s ทุกสัปดาห์ — แวะไปกดใจและทักคุยกันได้ ดอลลี่ตอบเองค่ะ",
  pinnedSongTitle: "Dolly (Pinned Official Track)",
  pinnedSongUrl: DOLLY_FLOW_MUSIC_URL,
  items: [
    {
      id: "default-stage-dance",
      title: "TOP-1919 Stage Dance Highlight — Round 24 (Rose Team)",
      tiktokUrl: `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`,
      thumbnail: withBasePath("/videos/poster-stage-dance.jpg"),
      localVideoSrc: withBasePath("/videos/dolly-stage-dance.mp4"),
      authorHandle: "@top1919s",
      pinned: true,
      addedAt: "2026-12-20",
      category: "dance",
    },
    {
      id: "default-mvp-queen",
      title: "MVP Queen Spotlight — VJ Dolly Official",
      tiktokUrl:
        "https://www.tiktok.com/@naomimouymumu?_r=1&_t=ZS-9CNbhwWcdVJ",
      thumbnail: withBasePath("/videos/poster-welcome.jpg"),
      localVideoSrc: withBasePath("/videos/dolly-welcome.mp4"),
      authorHandle: "@naomimouymumu",
      pinned: true,
      addedAt: "2026-12-20",
      category: "highlight",
    },
  ],
};
