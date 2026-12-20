import { NextRequest, NextResponse } from "next/server";
import { PROFILE_CONFIG } from "@/config/profile";
import { verifyAdminPin } from "@/lib/chat-store";
import {
  getTikTokWeeklyFeed,
  resolveTikTokMetadata,
  saveTikTokWeeklyFeed,
  type TikTokFeedItem,
} from "@/lib/tiktok-feed";

export const dynamic = "force-dynamic";

export async function GET() {
  const feed = await getTikTokWeeklyFeed();
  return NextResponse.json(feed, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
    },
  });
}

export async function POST(req: NextRequest) {
  const pin = req.headers.get("x-dolly-admin-pin");
  if (!(await verifyAdminPin(pin))) {
    return NextResponse.json({ error: "Invalid Admin PIN" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      action?: "add" | "delete" | "update_meta";
      url?: string;
      title?: string;
      pinned?: boolean;
      category?: "dance" | "song" | "highlight";
      id?: string;
      weeklyNote?: string;
      pinnedSongTitle?: string;
      pinnedSongUrl?: string;
    };

    const current = await getTikTokWeeklyFeed();

    if (body.action === "delete" && body.id) {
      const nextItems = current.items.filter((item) => item.id !== body.id);
      const saved = await saveTikTokWeeklyFeed({
        ...current,
        items: nextItems,
      });
      return NextResponse.json({ ok: true, feed: saved });
    }

    if (body.action === "update_meta") {
      const saved = await saveTikTokWeeklyFeed({
        ...current,
        weeklyNote:
          typeof body.weeklyNote === "string"
            ? body.weeklyNote.trim()
            : current.weeklyNote,
        pinnedSongTitle:
          typeof body.pinnedSongTitle === "string" &&
          body.pinnedSongTitle.trim()
            ? body.pinnedSongTitle.trim()
            : current.pinnedSongTitle,
        pinnedSongUrl:
          typeof body.pinnedSongUrl === "string" && body.pinnedSongUrl.trim()
            ? body.pinnedSongUrl.trim()
            : current.pinnedSongUrl,
      });
      return NextResponse.json({ ok: true, feed: saved });
    }

    // Default: add a new TikTok video link
    const rawUrl = body.url?.trim() ?? "";
    if (!rawUrl || !/tiktok\.com/i.test(rawUrl)) {
      return NextResponse.json(
        { error: "กรุณาวางลิงก์จาก TikTok ที่ถูกต้อง" },
        { status: 400 }
      );
    }

    const meta = await resolveTikTokMetadata(rawUrl);
    const id =
      meta.videoId || `tt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    const newItem: TikTokFeedItem = {
      id,
      title:
        body.title?.trim() ||
        meta.title ||
        `VJ Dolly TikTok Highlight • ${new Date().toISOString().slice(0, 10)}`,
      tiktokUrl: meta.canonicalUrl,
      thumbnail: meta.thumbnail || PROFILE_CONFIG.heroAssets.primaryPortrait,
      embedUrl: meta.videoId
        ? `https://www.tiktok.com/embed/v2/${encodeURIComponent(meta.videoId)}`
        : undefined,
      authorHandle: meta.authorHandle || `@${PROFILE_CONFIG.tiktokUsername}`,
      pinned: Boolean(body.pinned),
      addedAt: new Date().toISOString().slice(0, 10),
      category: body.category ?? "dance",
    };

    const deduped = current.items.filter((item) => item.id !== newItem.id);
    const nextItems = [newItem, ...deduped].slice(0, 12);

    const saved = await saveTikTokWeeklyFeed({
      ...current,
      items: nextItems,
    });

    return NextResponse.json({ ok: true, item: newItem, feed: saved });
  } catch {
    return NextResponse.json(
      { error: "ไม่สามารถบันทึกลิงก์ TikTok ได้ในขณะนี้" },
      { status: 500 }
    );
  }
}
