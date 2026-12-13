"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  Download,
  Megaphone,
  QrCode,
  Share2,
  Sparkles,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";

const POSTER_TEMPLATES = [
  {
    id: "cheek-heart",
    title: "Signature Pink Portrait",
    photo: PROFILE_CONFIG.heroAssets.primaryPortrait,
    badge: "OFFICIAL FAN APP",
    headline: "VJ DOLLY",
    subline: "Dance VJ Thailand 🇹🇭 • @TOP-1919",
  },
  {
    id: "crimson-stage",
    title: "Crimson Stage Energy",
    photo: PROFILE_CONFIG.heroAssets.stagePortrait,
    badge: "DAILY LIVE 04:00 - 08:00 ICT",
    headline: "LIVE ON STAGE",
    subline: "@naomimouymumu • @top1919s",
  },
  {
    id: "noir-ribbon",
    title: "Noir Ribbon Editorial",
    photo: PROFILE_CONFIG.heroAssets.editorialPortrait,
    badge: "OFFICIAL MOMENTS",
    headline: "VIBE WITH DOLLY",
    subline: "Photos • Reels • 1-on-1 Chat",
  },
];

const PROMO_CAPTIONS = [
  {
    lang: "🇹🇭 ภาษาไทย (TikTok / LINE / Facebook)",
    text: "💕 ติดตาม VJ Dolly (@naomimouymumu) แดนซ์วีเจประเทศไทย สังกัดห้อง @TOP-1919 / top 191\n⏰ ไลฟ์ประจำทุกวัน 04:00 - 08:00 น. (เวลาไทย)\n📲 โหลดเว็บแอป + รับแจ้งเตือนไลฟ์สด + ดูรูป/วิดีโอ + แชทส่วนตัว:\n👉 https://vj-dolly.vercel.app\n💰 เติมเหรียญ TikTok Coins ซัพพอร์ตดอลลี่: https://www.tiktok.com/coin?rc=M923HDJA&rie=",
  },
  {
    lang: "🇬🇧 English (Global Bio / IG / X)",
    text: "💕 Meet VJ Dolly (@naomimouymumu) — Dance VJ Thailand under @TOP-1919 / top 191!\n⏰ Daily TikTok LIVE: 04:00 – 08:00 AM ICT (auto-converted to your timezone)\n📲 Official Fan Web App, Moments, Reels & Live Alerts:\n👉 https://vj-dolly.vercel.app",
  },
  {
    lang: "🇨🇳 中文 (WeChat / 小红书 / 抖音)",
    text: "💕 泰国人气舞蹈主播 VJ Dolly (@naomimouymumu) — @TOP-1919 / top 191 官方粉丝站！\n⏰ 每日直播：04:00 - 08:00 AM（泰国时间）\n📲 手机桌面安装、直播开播提醒、官方照片视频：\n👉 https://vj-dolly.vercel.app",
  },
  {
    lang: "🇯🇵 日本語 / 🇰🇷 한국어",
    text: "💕 タイのダンスVJ Dolly (@naomimouymumu / @TOP-1919) 公式ファンWebアプリ！\n毎日 04:00–08:00 AM (タイ時間) TikTok LIVE配信中 ✨\n👉 https://vj-dolly.vercel.app",
  },
];

export function PromoMediaKitView() {
  const { lang } = useLanguage();
  const isThai = lang === "th";
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const officialUrl = "https://vj-dolly.vercel.app";
  const activeTpl = POSTER_TEMPLATES[selectedIdx] ?? POSTER_TEMPLATES[0];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  /**
   * Generates a crisp 1080x1920 (9:16) Dark-Pink Luxury Official Promo Poster PNG
   * ready to post directly to TikTok, Instagram Story, Facebook, LINE, or WeChat!
   */
  const downloadPoster9x16 = async () => {
    setDownloading(true);
    try {
      const W = 1080;
      const H = 1920;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Obsidian luxury backdrop
      ctx.fillStyle = "#09090D";
      ctx.fillRect(0, 0, W, H);

      // Load Dolly's photo
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.crossOrigin = "anonymous";
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = activeTpl.photo;
      });

      // Draw photo cleanly centered covering 9:16 canvas
      const imgRatio = img.width / img.height;
      const canvasRatio = W / H;
      let drawW = W;
      let drawH = H;
      let offsetX = 0;
      let offsetY = 0;
      if (imgRatio > canvasRatio) {
        drawW = H * imgRatio;
        offsetX = (W - drawW) / 2;
      } else {
        drawH = W / imgRatio;
        offsetY = (H - drawH) * 0.25;
      }
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

      // Luxury dark-pink top & bottom editorial vignettes
      const topGrad = ctx.createLinearGradient(0, 0, 0, 420);
      topGrad.addColorStop(0, "rgba(9, 9, 13, 0.84)");
      topGrad.addColorStop(1, "rgba(9, 9, 13, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, W, 420);

      const botGrad = ctx.createLinearGradient(0, H - 760, 0, H);
      botGrad.addColorStop(0, "rgba(9, 9, 13, 0)");
      botGrad.addColorStop(0.45, "rgba(18, 12, 22, 0.85)");
      botGrad.addColorStop(1, "rgba(9, 9, 13, 0.98)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, H - 760, W, 760);

      // Top Badge Pill
      ctx.fillStyle = "rgba(255, 77, 148, 0.28)";
      ctx.strokeStyle = "rgba(255, 182, 217, 0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 260, 90, 520, 74, 37);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#FFD6E9";
      ctx.font = "700 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(activeTpl.badge, W / 2, 137);

      // Bottom Editorial Headline
      ctx.fillStyle = "#FFB6D9";
      ctx.font = "italic 600 42px Georgia, serif";
      ctx.fillText("Official Moments & Fan App", W / 2, H - 470);

      ctx.fillStyle = "#FFF5F9";
      ctx.font = "800 124px sans-serif";
      ctx.fillText(activeTpl.headline, W / 2, H - 340);

      ctx.fillStyle = "#FFD6E9";
      ctx.font = "600 38px sans-serif";
      ctx.fillText(activeTpl.subline, W / 2, H - 270);

      // Schedule & Official CTA Pill
      ctx.fillStyle = "#FF4D94";
      ctx.beginPath();
      ctx.roundRect(140, H - 210, W - 280, 108, 54);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 36px sans-serif";
      ctx.fillText("vj-dolly.vercel.app", W / 2, H - 144);

      ctx.fillStyle = "#CBB6C2";
      ctx.font = "500 28px sans-serif";
      ctx.fillText(
        "Daily TikTok LIVE 04:00 – 08:00 AM (Thailand Time) • @naomimouymumu",
        W / 2,
        H - 56
      );

      const link = document.createElement("a");
      link.download = `VJ-Dolly-Official-Promo-${activeTpl.id}-9x16.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-28 pb-14 sm:px-6 sm:pt-36">
      <div className="mb-10">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.26em] text-[#ff4d94] uppercase">
          <Megaphone className="h-3.5 w-3.5" />
          <span>OFFICIAL PROMOTION & MEDIA KIT</span>
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-tight text-[#fff5f9] sm:text-5xl">
          {isThai
            ? "สื่อโฆษณา & โปสเตอร์โปรโมท VJ Dolly"
            : "Official Promo Posters & Media Kit"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#b6a3ae]">
          {isThai
            ? "ดาวน์โหลดโปสเตอร์โปรโมทแนวตั้ง 9:16 พร้อมแคปชันหลายภาษาและ QR Code สำหรับแชร์โปรโมท VJ Dolly (@naomimouymumu) และห้อง @TOP-1919 ได้ทันที"
            : "Download official 9:16 vertical posters, multi-language promo captions, and scannable QR cards to promote VJ Dolly (@naomimouymumu) everywhere."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: 9:16 OFFICIAL POSTER PREVIEW & DOWNLOADER */}
        <div className="glass-dolly rounded-[32px] p-5 sm:p-7 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ffd6e9]">
              <Sparkles className="h-4 w-4 text-[#ff4d94]" />
              <span>9:16 Story / Reel Poster (1080×1920)</span>
            </span>
          </div>

          {/* 3 Template Switcher Pills */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {POSTER_TEMPLATES.map((tpl, idx) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-all ${
                  selectedIdx === idx
                    ? "border-[#ff4d94] bg-[#ff4d94] text-white"
                    : "border-[#ffb6d9]/18 bg-[#15111d] text-[#cbb6c2] hover:border-[#ff4d94]/50"
                }`}
              >
                {tpl.title}
              </button>
            ))}
          </div>

          {/* Live 9:16 Poster Card Preview */}
          <div className="relative mx-auto mt-5 aspect-[9/16] max-h-[540px] w-full max-w-[304px] overflow-hidden rounded-[26px] border border-[#ffb6d9]/30 bg-[#09090d] shadow-[0_24px_60px_-18px_rgba(255,46,136,0.45)]">
            <Image
              src={activeTpl.photo}
              alt={activeTpl.title}
              fill
              sizes="304px"
              className="object-cover"
              style={{ objectPosition: "50% 35%" }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#09090d]/80 via-transparent to-[#09090d]/95" />

            <div className="absolute inset-x-4 top-4 flex justify-center">
              <span className="rounded-full border border-[#ffb6d9]/50 bg-[#ff4d94]/30 px-3 py-1 text-[10px] font-bold tracking-widest text-[#ffd6e9] backdrop-blur-md">
                {activeTpl.badge}
              </span>
            </div>

            <div className="absolute inset-x-4 bottom-4 text-center">
              <p className="font-[family-name:var(--font-editorial)] text-xs italic text-[#ffb6d9]">
                Official Moments & Fan App
              </p>
              <p className="mt-0.5 font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight text-white">
                {activeTpl.headline}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#ffd6e9]">
                {activeTpl.subline}
              </p>
              <div className="mt-3 rounded-full bg-[#ff4d94] px-4 py-2 text-xs font-extrabold text-white shadow-lg">
                vj-dolly.vercel.app
              </div>
              <p className="mt-2 text-[9px] text-[#cbb6c2]">
                Daily Live 04:00 – 08:00 AM ICT • @naomimouymumu
              </p>
            </div>
          </div>

          <button
            id="download-9x16-poster-btn"
            type="button"
            disabled={downloading}
            onClick={() => void downloadPoster9x16()}
            className="btn-dolly-primary mt-5 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold"
          >
            <Download className="h-4 w-4" />
            <span>
              {downloading
                ? "Generating 1080×1920 PNG..."
                : isThai
                  ? "ดาวน์โหลดโปสเตอร์ 9:16 (PNG คมชัด)"
                  : "Download 9:16 Promo Poster (PNG)"}
            </span>
          </button>
        </div>

        {/* RIGHT: READY-TO-POST AD CAPTIONS + QR CODE */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* Official QR Card */}
          <div className="glass-dolly flex flex-col items-center justify-between gap-5 rounded-[30px] p-6 sm:flex-row">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#ffb6d9]">
                <QrCode className="h-4 w-4 text-[#ff4d94]" />
                <span>Official QR Code & Direct Link</span>
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white">
                vj-dolly.vercel.app
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#b6a3ae]">
                {isThai
                  ? "เอาไปแปะบนจอไลฟ์, Bio TikTok, โปสเตอร์งาน หรือส่งให้แฟนคลับสแกนเข้าแอปได้ทันที"
                  : "Place on live stream overlays, TikTok bio, stage flyers, or share anywhere."}
              </p>
              <button
                type="button"
                onClick={() => void handleCopy("url", officialUrl)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/45 bg-[#ff4d94]/18 px-4 py-2 text-xs font-semibold text-[#ffd6e9] hover:bg-[#ff4d94] hover:text-white"
              >
                {copiedId === "url" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedId === "url"
                    ? "Copied Link!"
                    : "Copy https://vj-dolly.vercel.app"}
                </span>
              </button>
            </div>

            <div className="shrink-0 rounded-2xl bg-white p-2.5 shadow-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&color=09090D&bgcolor=FFFFFF&data=${encodeURIComponent(
                  officialUrl
                )}`}
                alt="QR Code for VJ Dolly Official Portal"
                width={140}
                height={140}
                className="rounded-lg"
              />
            </div>
          </div>

          {/* Multi-Language Ready-to-Post Captions */}
          <div className="glass-dolly rounded-[30px] p-6">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fff5f9]">
              {isThai
                ? "แคปชันโฆษณาพร้อมโพสต์ (กดคัดลอกได้เลย)"
                : "Ready-to-Post Official Captions"}
            </h2>
            <div className="mt-4 space-y-3">
              {PROMO_CAPTIONS.map((item) => (
                <div
                  key={item.lang}
                  className="rounded-2xl border border-[#ffb6d9]/14 bg-[#120f18]/85 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#ffb6d9]">
                      {item.lang}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(item.lang, item.text)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#ff4d94]/40 bg-[#ff4d94]/14 px-3 py-1 text-[11px] font-semibold text-[#ffd6e9] hover:bg-[#ff4d94] hover:text-white"
                    >
                      {copiedId === item.lang ? (
                        <Check className="h-3 w-3 text-emerald-300" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedId === item.lang ? "Copied!" : "Copy"}</span>
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed whitespace-pre-wrap text-[#d6c3ce]">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
