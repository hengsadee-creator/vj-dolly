import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { DOLLY_FLOW_MUSIC_URL } from "@/lib/audio";
import { readCloudDoc, writeCloudDoc } from "@/lib/cloud-db";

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

const FEED_DOC_KEY = "tiktok_weekly_feed_v1";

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

export function extractTikTokVideoId(url: string): string | null {
  const match = url.match(/\/(?:video|photo)\/(\d{10,25})/);
  return match?.[1] ?? null;
}

export async function resolveTikTokMetadata(rawUrl: string): Promise<{
  canonicalUrl: string;
  videoId: string | null;
  title: string | null;
  thumbnail: string | null;
  authorHandle: string | null;
}> {
  let canonicalUrl = rawUrl.trim();
  if (!/^https?:\/\//i.test(canonicalUrl)) {
    canonicalUrl = `https://${canonicalUrl}`;
  }

  let videoId = extractTikTokVideoId(canonicalUrl);

  // Follow shortlinks like vt.tiktok.com / vm.tiktok.com to get full canonical video URL
  if (!videoId && /(vt|vm)\.tiktok\.com/i.test(canonicalUrl)) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(canonicalUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        },
      });
      clearTimeout(t);
      if (res.url) {
        canonicalUrl = res.url;
        videoId = extractTikTokVideoId(res.url);
      }
    } catch {
      // Continue with original URL
    }
  }

  // Call TikTok official public oEmbed endpoint to pull real video thumbnail + caption
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 4500);
    const oembedRes = await fetch(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(canonicalUrl)}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    );
    clearTimeout(t);

    if (oembedRes.ok) {
      const data = (await oembedRes.json()) as {
        title?: string;
        thumbnail_url?: string;
        author_unique_id?: string;
        embed_product_id?: string;
      };
      const resolvedId = videoId ?? data.embed_product_id ?? null;
      return {
        canonicalUrl,
        videoId: resolvedId,
        title: data.title?.trim() || null,
        thumbnail: data.thumbnail_url?.trim() || null,
        authorHandle: data.author_unique_id
          ? `@${data.author_unique_id}`
          : null,
      };
    }
  } catch {
    // Graceful fallback if oEmbed is unreachable
  }

  return {
    canonicalUrl,
    videoId,
    title: null,
    thumbnail: null,
    authorHandle: null,
  };
}

export async function getTikTokWeeklyFeed(): Promise<TikTokWeeklyFeedDoc> {
  const saved = await readCloudDoc<TikTokWeeklyFeedDoc | null>(
    FEED_DOC_KEY,
    null
  );
  if (!saved || !Array.isArray(saved.items) || saved.items.length === 0) {
    return DEFAULT_TIKTOK_FEED;
  }
  return {
    ...DEFAULT_TIKTOK_FEED,
    ...saved,
    items: saved.items,
  };
}

export async function saveTikTokWeeklyFeed(
  doc: TikTokWeeklyFeedDoc
): Promise<TikTokWeeklyFeedDoc> {
  const normalized: TikTokWeeklyFeedDoc = {
    ...doc,
    updatedAt: new Date().toISOString(),
  };
  await writeCloudDoc(FEED_DOC_KEY, normalized);
  return normalized;
}
