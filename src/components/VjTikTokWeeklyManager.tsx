"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Pin, Plus, Trash2, Video } from "lucide-react";
import type { TikTokWeeklyFeedDoc } from "@/lib/tiktok-feed-types";

interface VjTikTokWeeklyManagerProps {
  adminPin: string;
  apiBase: string;
  onToast: (msg: string) => void;
}

export function VjTikTokWeeklyManager({
  adminPin,
  apiBase,
  onToast,
}: VjTikTokWeeklyManagerProps) {
  const [feed, setFeed] = useState<TikTokWeeklyFeedDoc | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [titleInput, setTitleInput] = useState("");
  const [pinned, setPinned] = useState(true);
  const [weeklyNote, setWeeklyNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch(`${apiBase}/api/tiktok-feed`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: TikTokWeeklyFeedDoc | null) => {
        if (!active || !data) return;
        setFeed(data);
        setWeeklyNote(data.weeklyNote ?? "");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiBase]);

  const handleAddClip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/tiktok-feed`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": adminPin,
        },
        body: JSON.stringify({
          action: "add",
          url: urlInput.trim(),
          title: titleInput.trim() || undefined,
          pinned,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        feed?: TikTokWeeklyFeedDoc;
        error?: string;
      };
      if (res.ok && data.feed) {
        setFeed(data.feed);
        setUrlInput("");
        setTitleInput("");
        onToast("✅ เพิ่มคลิป TikTok ลงหน้าเว็บเรียบร้อยแล้ว!");
      } else {
        onToast(data.error || "เพิ่มคลิปไม่สำเร็จ กรุณาเช็กลิงก์ TikTok");
      }
    } catch {
      onToast("เชื่อมต่อไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteClip = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/tiktok-feed`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": adminPin,
        },
        body: JSON.stringify({ action: "delete", id }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        feed?: TikTokWeeklyFeedDoc;
      };
      if (res.ok && data.feed) {
        setFeed(data.feed);
        onToast("🗑️ ลบคลิปออกจากหน้าเว็บแล้ว");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWeeklyNote = async () => {
    setBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/tiktok-feed`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": adminPin,
        },
        body: JSON.stringify({
          action: "update_meta",
          weeklyNote,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        feed?: TikTokWeeklyFeedDoc;
      };
      if (res.ok && data.feed) {
        setFeed(data.feed);
        onToast("✨ บันทึกข้อความอัปเดตประจำสัปดาห์แล้ว!");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass-dolly rounded-[26px] p-5">
      <div className="flex items-center gap-2">
        <Video className="h-4.5 w-4.5 text-[#ff4d94]" />
        <h2 className="text-sm font-extrabold text-[#fff5f9]">
          อัปเดตคลิป TikTok ประจำสัปดาห์ (ขึ้นเว็บทันที)
        </h2>
      </div>
      <p className="mt-1 text-xs text-[#cbb6c2]">
        วางลิงก์คลิปจากช่อง @naomimouymumu หรือ @top1919s ระบบจะดึงภาพปกและตัวเล่นวิดีโอขึ้นหน้าเว็บให้อัตโนมัติทุกสัปดาห์
      </p>

      <form onSubmit={(e) => void handleAddClip(e)} className="mt-4 space-y-2.5">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="วางลิงก์คลิป TikTok (เช่น https://www.tiktok.com/@naomimouymumu/video/...)"
          className="w-full rounded-xl border border-white/14 bg-[#120e19] px-3.5 py-2.5 text-xs text-white placeholder-[#7f6a77] focus:border-[#ff4d94] focus:outline-none"
        />
        <input
          type="text"
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          placeholder="ชื่อคลิปสั้นๆ (ไม่บังคับ — ถ้าเว้นว่างระบบดึงชื่อจาก TikTok ให้)"
          className="w-full rounded-xl border border-white/14 bg-[#120e19] px-3.5 py-2.5 text-xs text-white placeholder-[#7f6a77] focus:border-[#ff4d94] focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#e5d2dc]">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="accent-[#ff4d94]"
            />
            <Pin className="h-3.5 w-3.5 text-[#d9a679]" />
            <span>ปักหมุดคลิปเด่นประจำสัปดาห์</span>
          </label>

          <button
            type="submit"
            disabled={busy || !urlInput.trim()}
            className="btn-dolly-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>เพิ่มคลิปลงเว็บ</span>
          </button>
        </div>
      </form>

      {/* Weekly Note Editor */}
      <div className="mt-4 border-t border-white/10 pt-4">
        <label className="block text-[11px] font-semibold text-[#d9a679]">
          ข้อความประจำสัปดาห์ใต้หัวข้อ TikTok
        </label>
        <div className="mt-1.5 flex gap-2">
          <input
            type="text"
            value={weeklyNote}
            onChange={(e) => setWeeklyNote(e.target.value)}
            className="flex-1 rounded-xl border border-white/14 bg-[#120e19] px-3 py-2 text-xs text-white focus:border-[#ff4d94] focus:outline-none"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSaveWeeklyNote()}
            className="rounded-xl border border-white/16 bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-white hover:bg-white/12 disabled:opacity-50"
          >
            บันทึก
          </button>
        </div>
      </div>

      {/* Existing Clips List */}
      {feed && feed.items.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
          <p className="text-[11px] font-semibold text-[#cbb6c2]">
            คลิปที่โชว์อยู่บนเว็บตอนนี้ ({feed.items.length})
          </p>
          {feed.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#120e19]/80 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">
                  {item.pinned ? "📌 " : ""}
                  {item.title}
                </p>
                <p className="truncate text-[10px] text-[#9f8a96]">
                  {item.authorHandle} · {item.addedAt}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={item.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-[#cbb6c2] hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDeleteClip(item.id)}
                  aria-label="Delete clip"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
