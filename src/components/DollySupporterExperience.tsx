"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Coins,
  Crown,
  MessageCircleHeart,
  Share2,
} from "lucide-react";
import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import type { SupportedLang } from "@/i18n/types";

const DOLLY_DIRECT_TIKTOK_URL =
  "https://www.tiktok.com/@naomimouymumu?_r=1&_t=ZS-9CNbhwWcdVJ";
const TOP1919_CHANNEL_URL = `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`;
const COIN_RECHARGE_URL = "https://www.tiktok.com/coin?rc=M923HDJA&rie=";
const ROSE_STORAGE_KEY = "vj_dolly_rose_vibes_v1";
const ROSE_EVENT = "vj-dolly-rose-vibe-event";

function subscribeRose(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(ROSE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(ROSE_EVENT, cb);
  };
}

function getRoseSnapshot(): number {
  try {
    const raw = Number(window.localStorage.getItem(ROSE_STORAGE_KEY));
    if (Number.isFinite(raw) && raw > 0) return raw;
  } catch {
    // Ignore
  }
  return 0;
}

function getServerRoseSnapshot(): number {
  return 0;
}

interface GiftCopy {
  eyebrow: string;
  title: string;
  subtitle: string;
  roseTag: string;
  roseTitle: string;
  roseCoins: string;
  roseDesc: string;
  roseBtn: string;
  roseBtnSent: string;
  roseCounterSuffix: string;
  roseThankYou: string;
  lionTag: string;
  lionTitle: string;
  lionCoins: string;
  lionDesc: string;
  lionCta: string;
  universeTitle: string;
  universeCoins: string;
  universeDesc: string;
  castleTitle: string;
  castleCoins: string;
  castleDesc: string;
  voluntaryNote: string;
  dmCta: string;
  top1919Cta: string;
  coinCta: string;
  shareBtn: string;
  copiedBtn: string;
}

const TH_COPY: GiftCopy = {
  eyebrow: "DOLLY'S TIKTOK GIFT WISHLIST • TOP-1919",
  title: "ของขวัญประจำตัว & ของขวัญในฝันของดอลลี่",
  subtitle:
    "ทุกกำลังใจมาจากความเต็มใจเสมอ แค่แวะมาทักทายด้วยดอกกุหลาบ หรือร่วมสร้างโมเมนต์สุดพิเศษด้วยของขวัญใหญ่ในห้องไลฟ์ @top1919s ก็ทำให้ดอลลี่ยิ้มกว้างที่สุดแล้วค่ะ",
  roseTag: "ของขวัญประจำตัวดอลลี่",
  roseTitle: "TikTok Rose — ดอกกุหลาบ",
  roseCoins: "1 Coin",
  roseDesc:
    "สัญลักษณ์ความอบอุ่นประจำตัวของดอลลี่ ส่งกุหลาบดอกเล็กๆ แทนคำทักทายที่แสนจริงใจ เพื่อให้ดอลลี่ยิ้มหวานและจดจำคุณได้ตั้งแต่แรกเจอ",
  roseBtn: "ส่งดอกกุหลาบให้ดอลลี่ 🌹",
  roseBtnSent: "ส่งดอกกุหลาบแล้ว 🌹 แตะส่งเพิ่มได้อีก",
  roseCounterSuffix: "ดอกกุหลาบแห่งความอบอุ่นจากแฟนคลับ",
  roseThankYou:
    "ขอบคุณสำหรับดอกกุหลาบนะคะ 🌹 อยากคุยกับดอลลี่ใกล้ชิดกว่านี้ ทักแชทมาที่ TikTok @naomimouymumu ได้เลย ดอลลี่อ่านและตอบเองค่ะ!",
  lionTag: "ของขวัญใหญ่ในฝันอันดับ 1",
  lionTitle: "TikTok Lion — สิงโตทองคำ",
  lionCoins: "29,999 Coins",
  lionDesc:
    "ของขวัญใหญ่ระดับตำนานที่ดอลลี่ฝันอยากเห็นสักครั้งบนหน้าจอไลฟ์ @top1919s พร้อมฉลองโชว์เต้นสุดพิเศษและทักทายขอบคุณส่วนตัวใน TikTok DM",
  lionCta: "ไปห้องไลฟ์ TOP-1919",
  universeTitle: "TikTok Universe — จักรวาล",
  universeCoins: "44,999 Coins",
  universeDesc: "โมเมนต์ประวัติศาสตร์สว่างไสวทั้งเวที TOP-1919 และความทรงจำ VIP ที่ไม่มีวันลืม",
  castleTitle: "Royal Castle — ปราสาทในฝัน",
  castleCoins: "20,000 Coins",
  castleDesc: "เติมความฝันให้ห้องเต้นเต็มไปด้วยแสงดาว พร้อมคำขอบคุณสุดอบอุ่นจากดอลลี่",
  voluntaryNote:
    "สนับสนุนตามความสบายใจเสมอ — แค่แวะมาคุย ทักทาย หรือติดตามช่อง ดอลลี่ก็ดีใจมากแล้วค่ะ",
  dmCta: "ทักแชท TikTok ดอลลี่ (@naomimouymumu)",
  top1919Cta: "ติดตามช่อง TOP-1919 (@top1919s)",
  coinCta: "เติมเหรียญ TikTok",
  shareBtn: "แชร์เว็บดอลลี่",
  copiedBtn: "คัดลอกลิงก์แล้ว",
};

const EN_COPY: GiftCopy = {
  eyebrow: "DOLLY'S TIKTOK GIFT WISHLIST • TOP-1919",
  title: "Signature Rose & Dream Stage Gifts",
  subtitle:
    "Support is always freely given from the heart. Whether you say hello with Dolly's signature Rose or light up the @top1919s stage with a legendary gift, your warmth means everything.",
  roseTag: "Dolly's Signature Gift",
  roseTitle: "TikTok Rose",
  roseCoins: "1 Coin",
  roseDesc:
    "Dolly's beloved personal signature gift — a warm, effortless hello that sparks an instant smile and starts a genuine friendship.",
  roseBtn: "Send Dolly a Rose 🌹",
  roseBtnSent: "Rose Sent 🌹 Tap to send another",
  roseCounterSuffix: "warm roses sent by supporters worldwide",
  roseThankYou:
    "Thank you for the Rose! 🌹 Come say hi directly on TikTok @naomimouymumu — Dolly reads and replies personally!",
  lionTag: "#1 Ultimate Dream Gift",
  lionTitle: "TikTok Lion",
  lionCoins: "29,999 Coins",
  lionDesc:
    "Dolly's ultimate dream gift on the TOP-1919 LIVE stage — celebrated with a joyful signature dance spotlight and a heartfelt personal thank-you in TikTok DM.",
  lionCta: "Visit TOP-1919 Channel",
  universeTitle: "TikTok Universe",
  universeCoins: "44,999 Coins",
  universeDesc:
    "An unforgettable VIP spotlight lighting up the entire TOP-1919 dance room.",
  castleTitle: "Fantasy Castle",
  castleCoins: "20,000 Coins",
  castleDesc:
    "A fairytale stage moment celebrated live with Dolly's warmest Thai hospitality.",
  voluntaryNote:
    "Always voluntary, zero pressure — your kind presence and hello in TikTok chat are already a gift.",
  dmCta: "DM Dolly on TikTok (@naomimouymumu)",
  top1919Cta: "Follow TOP-1919 (@top1919s)",
  coinCta: "Official TikTok Coins",
  shareBtn: "Share Portal",
  copiedBtn: "Link Copied",
};

const EXTRA_OVERRIDES: Partial<Record<SupportedLang, Partial<GiftCopy>>> = {
  "zh-CN": {
    title: "Dolly 专属玫瑰与梦想大礼清单",
    roseTag: "Dolly 专属代表礼物",
    roseTitle: "TikTok 玫瑰 Rose",
    lionTag: "最期待的梦想大礼 #1",
    lionTitle: "TikTok 狮子 Lion",
    dmCta: "私信 Dolly (@naomimouymumu) — 本人亲自回复",
    top1919Cta: "关注 TOP-1919 (@top1919s)",
  },
  "zh-TW": {
    title: "Dolly 專屬玫瑰與夢想大禮清單",
    roseTag: "Dolly 專屬代表禮物",
    lionTag: "最期待的夢想大禮 #1",
    dmCta: "私訊 Dolly (@naomimouymumu) — 本人親自回覆",
  },
  ja: {
    title: "Dollyの定番バラ＆憧れビッグギフト",
    roseTag: "Dollyの定番ギフト",
    lionTag: "一番憧れのビッグギフト #1",
    dmCta: "TikTokでDollyにDMを送る (@naomimouymumu)",
  },
  ko: {
    title: "Dolly 시그니처 장미 & 드림 빅 기프트",
    roseTag: "Dolly 시그니처 기프트",
    lionTag: "가장 꿈꾸는 빅 기프트 #1",
    dmCta: "틱톡에서 Dolly에게 DM 보내기 (@naomimouymumu)",
  },
  ar: {
    title: "قائمة هدايا دوللي المفضلة — الوردة والأسد",
    roseTag: "هدية دوللي المميزة",
    lionTag: "هدية الحلم الأولى #1",
    dmCta: "راسل دوللي على تيك توك (@naomimouymumu)",
  },
};

function getCopy(lang: SupportedLang): GiftCopy {
  if (lang === "th") return TH_COPY;
  const ov = EXTRA_OVERRIDES[lang];
  return ov ? { ...EN_COPY, ...ov } : EN_COPY;
}

interface PetalBurst {
  id: number;
  x: number;
}

export function DollySupporterExperience() {
  const { lang } = useLanguage();
  const copy = getCopy(lang);
  const personalRoses = useSyncExternalStore(
    subscribeRose,
    getRoseSnapshot,
    getServerRoseSnapshot
  );

  const [bursts, setBursts] = useState<PetalBurst[]>([]);
  const [copied, setCopied] = useState(false);

  const totalRoses = 28490 + personalRoses;
  const hasSentRose = personalRoses > 0;

  const handleSendRose = () => {
    const next = personalRoses + 1;
    try {
      window.localStorage.setItem(ROSE_STORAGE_KEY, String(next));
    } catch {
      // Ignore
    }
    window.dispatchEvent(new Event(ROSE_EVENT));

    const created: PetalBurst[] = Array.from({ length: 4 }, (_, i) => ({
      id: Date.now() + i,
      x: (i - 1.5) * 24,
    }));
    setBursts((prev) => [...prev.slice(-8), ...created]);
    window.setTimeout(() => {
      setBursts((prev) =>
        prev.filter((b) => !created.some((c) => c.id === b.id))
      );
    }, 950);
  };

  const handleShare = async () => {
    const shareUrl = "https://vj-dolly.vercel.app";
    const shareText =
      lang === "th"
        ? "ทำความรู้จัก VJ Dolly (@naomimouymumu) & TOP-1919 วีเจสายเต้นอบอุ่น ทักคุยใน TikTok ดอลลี่ตอบเอง 🌹"
        : "Meet VJ Dolly (@naomimouymumu) & TOP-1919 — Thailand's warm, radiant Dance VJ 🌹";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "VJ Dolly Official Portal",
          text: shareText,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        // Ignore
      }
    }
  };

  return (
    <section
      id="supporter-circle"
      className="mx-auto mt-20 w-full max-w-6xl px-4 sm:mt-28 sm:px-6"
    >
      {/* Clean Editorial Header */}
      <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#d9a679] uppercase">
            {copy.eyebrow}
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#faf6f8] sm:text-4xl">
            {copy.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#a699a1]">
            {copy.subtitle}
          </p>
        </div>

        <button
          id="viral-share-portal-btn"
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex w-fit items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#e7dde2] transition-colors hover:border-white/25 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>{copy.copiedBtn}</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 text-[#d9a679]" />
              <span>{copy.shareBtn}</span>
            </>
          )}
        </button>
      </div>

      {/* Featured Duo: Signature Rose (Left) & #1 Dream TikTok Lion (Right) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 1. Signature Rose Card */}
        <div className="editorial-card relative flex flex-col justify-between overflow-hidden rounded-[26px] p-6 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0a090d] sm:h-32 sm:w-32">
              <Image
                src={withBasePath("/gifts/gift-rose.jpg")}
                alt="TikTok Rose — Dolly's Signature Gift"
                fill
                sizes="128px"
                className="object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold tracking-[0.16em] text-[#e85d8a] uppercase">
                  {copy.roseTag}
                </span>
                <span className="rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-[#f3c4d5]">
                  {copy.roseCoins}
                </span>
              </div>
              <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#faf6f8]">
                {copy.roseTitle}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#b2a6ad] sm:text-sm">
                {copy.roseDesc}
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-white/8 pt-5">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div className="relative">
                <AnimatePresence>
                  {bursts.map((b) => (
                    <motion.span
                      key={b.id}
                      initial={{ opacity: 1, y: 0, x: b.x, scale: 0.8 }}
                      animate={{ opacity: 0, y: -58, x: b.x * 1.3, scale: 1.25 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.9, ease: "easeOut" }}
                      className="pointer-events-none absolute -top-2 left-1/2 z-20 text-base select-none"
                    >
                      🌹
                    </motion.span>
                  ))}
                </AnimatePresence>
                <button
                  id="send-good-luck-spark-btn"
                  type="button"
                  onClick={handleSendRose}
                  className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
                >
                  <span>{hasSentRose ? copy.roseBtnSent : copy.roseBtn}</span>
                </button>
              </div>

              <p className="tabular-nums text-xs text-[#9b8f96]">
                <strong className="font-semibold text-[#faf6f8]">
                  {totalRoses.toLocaleString()}
                </strong>{" "}
                {copy.roseCounterSuffix}
              </p>
            </div>

            <AnimatePresence>
              {hasSentRose && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: "auto", marginTop: 14 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex flex-col items-start justify-between gap-2.5 rounded-2xl border border-[#e85d8a]/30 bg-[#e85d8a]/10 p-3.5 sm:flex-row sm:items-center">
                    <p className="text-xs leading-relaxed text-[#faf6f8]">
                      {copy.roseThankYou}
                    </p>
                    <a
                      href={DOLLY_DIRECT_TIKTOK_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#09080c] transition-opacity hover:opacity-90"
                    >
                      <span>TikTok DM</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* 2. #1 Ultimate Dream Gift — TikTok Lion Card */}
        <div className="editorial-card relative flex flex-col justify-between overflow-hidden rounded-[26px] border-[#d9a679]/28 p-6 sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-[#d9a679]/30 bg-[#0a090d] sm:h-32 sm:w-32">
              <Image
                src={withBasePath("/gifts/gift-lion.jpg")}
                alt="TikTok Lion — Dolly's #1 Dream Gift (29,999 Coins)"
                fill
                sizes="128px"
                className="object-cover"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.16em] text-[#d9a679] uppercase">
                  <Crown className="h-3.5 w-3.5" />
                  {copy.lionTag}
                </span>
                <span className="rounded-full border border-[#d9a679]/30 bg-[#d9a679]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#f3d4b4]">
                  {copy.lionCoins}
                </span>
              </div>
              <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold text-[#faf6f8]">
                {copy.lionTitle}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#b2a6ad] sm:text-sm">
                {copy.lionDesc}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-5">
            <a
              id="supporter-lion-channel-cta"
              href={TOP1919_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#d9a679] px-5 py-2.5 text-xs font-bold text-[#09080c] transition-opacity hover:opacity-90"
            >
              <span>{copy.lionCta}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <a
              id="supporter-coins-cta"
              href={COIN_RECHARGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d9a679] transition-colors hover:text-white"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>{copy.coinCta}</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Compact Secondary Dream Gifts Row (Universe & Castle) */}
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="editorial-card flex items-center gap-4 rounded-[22px] p-4 sm:p-5">
          <div className="relative h-18 w-18 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#0a090d]">
            <Image
              src={withBasePath("/gifts/gift-universe.jpg")}
              alt="TikTok Universe Gift"
              fill
              sizes="72px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#faf6f8] sm:text-base">
                {copy.universeTitle}
              </h3>
              <span className="text-[11px] font-semibold text-[#d9a679]">
                {copy.universeCoins}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#a699a1]">
              {copy.universeDesc}
            </p>
          </div>
        </div>

        <div className="editorial-card flex items-center gap-4 rounded-[22px] p-4 sm:p-5">
          <div className="relative h-18 w-18 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#0a090d]">
            <Image
              src={withBasePath("/gifts/gift-castle.jpg")}
              alt="TikTok Fantasy Castle Gift"
              fill
              sizes="72px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#faf6f8] sm:text-base">
                {copy.castleTitle}
              </h3>
              <span className="text-[11px] font-semibold text-[#d9a679]">
                {copy.castleCoins}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#a699a1]">
              {copy.castleDesc}
            </p>
          </div>
        </div>
      </div>

      {/* Minimalist Direct Contact Bar */}
      <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-white/8 pt-6 sm:flex-row sm:items-center">
        <p className="text-xs text-[#9b8f96]">{copy.voluntaryNote}</p>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            id="supporter-dm-dolly-cta"
            href={DOLLY_DIRECT_TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            <MessageCircleHeart className="h-3.5 w-3.5" />
            <span>{copy.dmCta}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            id="supporter-top1919-cta"
            href={TOP1919_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-[#faf6f8] transition-colors hover:border-white/28"
          >
            <span>{copy.top1919Cta}</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
          </a>
        </div>
      </div>
    </section>
  );
}
