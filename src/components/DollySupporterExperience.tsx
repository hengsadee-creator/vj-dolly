"use client";

import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Coins,
  Crown,
  ExternalLink,
  Gift,
  Globe2,
  Heart,
  MessageCircleHeart,
  Share2,
  Sparkles,
  Star,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import type { SupportedLang } from "@/i18n/types";

type TrafficSource =
  | "tiktok"
  | "instagram"
  | "facebook"
  | "line"
  | "youtube"
  | "twitter"
  | "telegram"
  | "google"
  | "direct";

const DOLLY_DIRECT_TIKTOK_URL =
  "https://www.tiktok.com/@naomimouymumu?_r=1&_t=ZS-9CNbhwWcdVJ";
const TOP1919_CHANNEL_URL = `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`;
const COIN_RECHARGE_URL = "https://www.tiktok.com/coin?rc=M923HDJA&rie=";
const LUCK_STORAGE_KEY = "vj_dolly_luck_vibes_v1";
const LUCK_EVENT = "vj-dolly-luck-vibe-event";

function subscribeNoop() {
  return () => {};
}

function detectTrafficSourceClient(): TrafficSource {
  if (typeof window === "undefined") return "direct";
  const params = new URLSearchParams(window.location.search);
  const hint = `${params.get("utm_source") ?? ""} ${params.get("ref") ?? ""} ${document.referrer ?? ""}`.toLowerCase();
  if (hint.includes("tiktok")) return "tiktok";
  if (hint.includes("instagram") || hint.includes("ig")) return "instagram";
  if (hint.includes("facebook") || hint.includes("fb")) return "facebook";
  if (hint.includes("line")) return "line";
  if (hint.includes("youtube") || hint.includes("youtu.be")) return "youtube";
  if (hint.includes("twitter") || hint.includes("t.co") || hint.includes("x.com"))
    return "twitter";
  if (hint.includes("telegram") || hint.includes("t.me")) return "telegram";
  if (hint.includes("google") || hint.includes("bing") || hint.includes("yahoo"))
    return "google";
  return "direct";
}

function getServerSource(): TrafficSource {
  return "direct";
}

function subscribeLuck(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(LUCK_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(LUCK_EVENT, cb);
  };
}

function getLuckSnapshot(): number {
  try {
    const raw = Number(window.localStorage.getItem(LUCK_STORAGE_KEY));
    if (Number.isFinite(raw) && raw > 0) return raw;
  } catch {
    // Ignore
  }
  return 0;
}

function getServerLuckSnapshot(): number {
  return 0;
}

interface SupporterCopy {
  sourceWelcome: Record<TrafficSource, string>;
  charmEyebrow: string;
  charmTitle: string;
  charmSubtitle: string;
  pillars: Array<{
    emoji: string;
    title: string;
    desc: string;
  }>;
  luckBtn: string;
  luckBtnSent: string;
  luckCounterLabel: string;
  luckSecretNote: string;
  giftEyebrow: string;
  giftTitle: string;
  giftSubtitle: string;
  giftNote: string;
  tiers: Array<{
    badge: string;
    title: string;
    vibe: string;
    reaction: string;
  }>;
  dmCta: string;
  dmSub: string;
  top1919Cta: string;
  coinCta: string;
  shareTitle: string;
  shareSubtitle: string;
  shareBtn: string;
  copiedBtn: string;
}

const THAI_COPY: SupporterCopy = {
  sourceWelcome: {
    tiktok: "มาจาก TikTok ใช่ไหมคะ? ยินดีต้อนรับสู่บ้านดอลลี่ — ทักแชทใน TikTok @naomimouymumu ดอลลี่ตอบเองทุกข้อความ 💕",
    instagram: "ยินดีต้อนรับเพื่อนจาก Instagram ✨ กดติดตามและทักคุยกับดอลลี่ใน TikTok @naomimouymumu ได้เลยนะคะ",
    facebook: "ยินดีต้อนรับเพื่อนจาก Facebook 💕 ขอบคุณที่แวะมาเจอกัน ทักมาคุยใน TikTok @naomimouymumu ดอลลี่รอตอบอยู่นะ!",
    line: "ยินดีต้อนรับเพื่อนจาก LINE ✨ มาเป็นดาวนำโชคและทักทายดอลลี่ได้ที่ TikTok @naomimouymumu เลยนะคะ",
    youtube: "ยินดีต้อนรับเพื่อนจาก YouTube 🎬 ชอบคลิปเต้นของดอลลี่ แวะมาทักกันสดๆ ที่ @naomimouymumu & @top1919s นะคะ",
    twitter: "ยินดีต้อนรับเพื่อนจาก X ✨ ดีใจจังที่ค้นหาเจอ ทักมาคุยกับดอลลี่ใน TikTok @naomimouymumu ได้เลย!",
    telegram: "ยินดีต้อนรับครอบครัว Telegram ✈️ ขอบคุณที่อยู่ข้างดอลลี่เสมอ มาเจอกันใน TikTok @naomimouymumu นะคะ",
    google: "ดีใจจังที่คุณค้นหาเจอดอลลี่บน Google ✨ ที่นี่คือเว็บทางการของ VJ Dolly (@naomimouymumu) & TOP-1919 ค่ะ",
    direct: "ยินดีต้อนรับสู่บ้านอย่างเป็นทางการของ VJ Dolly ✨ นุ่มนิ่ม อบอุ่น ยิ้มหวาน — ทักมาคุยใน TikTok ดอลลี่ตอบเองทุกวัน 💕",
  },
  charmEyebrow: "เสน่ห์ความน่ารักที่ใครอยู่ใกล้ก็โชคดี",
  charmTitle: "นุ่มนิ่ม อบอุ่น เป็นกันเอง — ดาวนำโชคของคุณจากประเทศไทย",
  charmSubtitle:
    "เสน่ห์ของดอลลี่ไม่ได้อยู่ที่ความสมบูรณ์แบบที่จับต้องไม่ได้ แต่อยู่ที่ความละมุน แก้มน่ารัก รอยยิ้มจริงใจ และพลังบวกที่ทำให้ผู้สนับสนุนทุกวัยทั่วโลกรู้สึกอบอุ่นใจและพิเศษทุกครั้งที่ได้คุยกัน",
  pillars: [
    {
      emoji: "🌸",
      title: "ละมุน น่ารัก มีเสน่ห์ไม่เหมือนใคร",
      desc: "ความน่ารักแบบธรรมชาติ หุ่นละมุนดูดีมีน้ำมีนวล ยิ้มหวานสดใส ทำให้ห้องไลฟ์เต็มไปด้วยความสุขและความสบายใจ",
    },
    {
      emoji: "🍀",
      title: "พลังบวกแห่งความโชคดี (Lucky Charm)",
      desc: "ทุกการเต้นและทุกคำทักทายบนเวที TOP-1919 ตั้งใจส่งความโชคดีและรอยยิ้มกลับไปให้พี่ๆ ผู้สนับสนุนทุกคน",
    },
    {
      emoji: "💬",
      title: "ทักมาใน TikTok — ดอลลี่ตอบเอง!",
      desc: "ไม่ว่าจะอยู่ที่ประเทศไหน วัยไหน แค่ทักข้อความมาที่ @naomimouymumu ดอลลี่อ่านและตอบกลับด้วยความใส่ใจด้วยตัวเอง",
    },
  ],
  luckBtn: "✨ แตะส่งพลังโชคดีให้ดอลลี่",
  luckBtnSent: "💕 ส่งพลังโชคดีให้ดอลลี่แล้ว! แตะส่งเพิ่มได้อีก",
  luckCounterLabel: "พลังความอบอุ่นจากแฟนคลับทั่วโลก",
  luckSecretNote:
    "ขอบคุณที่เป็นดาวนำโชคของดอลลี่นะคะ 💕 อยากคุยกันใกล้ชิดกว่านี้ ทักแชทมาที่ TikTok @naomimouymumu ได้เลย ดอลลี่ตอบเองค่ะ!",
  giftEyebrow: "TOP-1919 • วงโคจรแห่งความสุขและความเต็มใจ",
  giftTitle: "ทุกกำลังใจจากใจจริง เติมแสงให้เวที TOP-1919",
  giftSubtitle:
    "ไม่มีการบังคับหรือกดดัน แค่แวะมาทักทาย กดติดตาม หรือร่วมส่งของขวัญด้วยความสุขใจในห้องไลฟ์ @top1919s ก็ทำให้ดอลลี่ยิ้มกว้างและจดจำคุณเป็นคนพิเศษแล้วค่ะ",
  giftNote: "✨ สนับสนุนอย่างสบายใจในแบบของคุณ — แค่มาคุยกันดอลลี่ก็ดีใจมากแล้ว",
  tiers: [
    {
      badge: "Warm Hello",
      title: "🌹 ดอกกุหลาบ & หัวใจทักทาย",
      vibe: "เริ่มต้นมิตรภาพอันอบอุ่น",
      reaction: "ดอลลี่ยิ้มหวานทักทายชื่อคุณสดๆ ในไลฟ์ พร้อมส่งพลังบวกให้ทั้งวัน",
    },
    {
      badge: "Lucky Star",
      title: "🦋 ดาวนำโชค & โชว์สเต็ปพิเศษ",
      vibe: "เติมสีสันให้โชว์ TOP-1919",
      reaction: "โชว์เต้นเพลงพิเศษพร้อมกล่าวขอบคุณชื่อคุณอย่างอบอุ่นกลางเวที @top1919s",
    },
    {
      badge: "VIP Inner Circle",
      title: "🌌 กาแล็กซี & คนสำคัญของดอลลี่",
      vibe: "ช่วงเวลาสุดพิเศษที่ไม่มีวันลืม",
      reaction: "ฉลองโมเมนต์สุดประทับใจบนเวที พร้อมทักทายขอบคุณส่วนตัวทาง TikTok DM @naomimouymumu",
    },
  ],
  dmCta: "ทักคุยกับดอลลี่ใน TikTok (@naomimouymumu)",
  dmSub: "ดอลลี่อ่านและตอบเอง • รองรับเพื่อนทั่วโลก",
  top1919Cta: "ติดตาม & สนับสนุนช่อง TOP-1919 (@top1919s)",
  coinCta: "เติมเหรียญ TikTok Official",
  shareTitle: "ชวนเพื่อนทั่วโลกมารู้จักดอลลี่ ✨",
  shareSubtitle: "แชร์เว็บนี้ไปยัง TikTok, LINE, Facebook, X หรือ WhatsApp ได้ในคลิกเดียว",
  shareBtn: "แชร์เว็บดอลลี่",
  copiedBtn: "คัดลอกลิงก์แล้ว!",
};

const EN_COPY: SupporterCopy = {
  sourceWelcome: {
    tiktok: "Came from TikTok? Welcome to Dolly's Inner Circle — DM @naomimouymumu directly on TikTok, she personally replies! 💕",
    instagram: "Welcome from Instagram ✨ Follow & message Dolly directly on TikTok @naomimouymumu anytime!",
    facebook: "Welcome from Facebook 💕 So glad you found us — say hi to Dolly on TikTok @naomimouymumu, she replies personally!",
    line: "Welcome from LINE ✨ Step into Dolly's warm global circle & chat directly on TikTok @naomimouymumu.",
    youtube: "Welcome from YouTube 🎬 Love her dance vibes? Come vibe live on @naomimouymumu & @top1919s!",
    twitter: "Welcome from X ✨ You found Thailand's warmest Dance VJ — DM @naomimouymumu on TikTok anytime!",
    telegram: "Welcome back, Telegram family ✈️ Thank you for always cheering Dolly on — let's chat on @naomimouymumu!",
    google: "Glad you discovered VJ Dolly on Google ✨ Official Global Hub for @naomimouymumu & TOP-1919 Thailand.",
    direct: "Welcome to VJ Dolly's Official Global Portal ✨ Soft, Curvy & Radiant — DM her on TikTok, she replies personally! 💕",
  },
  charmEyebrow: "YOUR RADIANT THAI LUCKY CHARM",
  charmTitle: "Soft, Curvy & Unforgettable — Genuine Warmth Without Walls",
  charmSubtitle:
    "Dolly isn't a distant, untouchable screen star. Her cute rosy cheeks, soft curvy confidence, joyful Thai smile, and sincere heart make supporters of every age and every country feel genuinely welcomed, appreciated, and lucky.",
  pillars: [
    {
      emoji: "🌸",
      title: "Curvy, Cute & Naturally Radiant",
      desc: "Graceful plus-size charm, glowing warmth, and joyful dance energy that brings real comfort and happiness to every live room.",
    },
    {
      emoji: "🍀",
      title: "Your Good-Luck Charm on Stage",
      desc: "Every smile, wave, and dance step on TOP-1919 (@top1919s) is shared to spark good fortune and bright vibes for her supporters.",
    },
    {
      emoji: "💬",
      title: "DM on TikTok — Dolly Replies Herself!",
      desc: "From Tokyo to New York, Dubai to London — drop a message at @naomimouymumu on TikTok and Dolly will personally write back.",
    },
  ],
  luckBtn: "✨ Send Good-Luck Spark to Dolly",
  luckBtnSent: "💕 Good-Luck Spark Sent! Tap to send more warmth",
  luckCounterLabel: "Warm sparks sent by global supporters",
  luckSecretNote:
    "Thank you for being Dolly's Lucky Star today! 💕 Want to say hi directly? Send a message on TikTok @naomimouymumu — Dolly reads & replies personally!",
  giftEyebrow: "TOP-1919 • PURE JOY, ZERO PRESSURE",
  giftTitle: "Celebrate the Moment & Light Up TOP-1919 Together",
  giftSubtitle:
    "True support always comes freely from the heart. Whether you stop by to smile, follow @top1919s, or send a joyful LIVE gift, your kindness makes Dolly feel like the luckiest creator in Thailand.",
  giftNote: "✨ Always voluntary, always heartfelt — your warm presence alone means the world.",
  tiers: [
    {
      badge: "Warm Hello",
      title: "🌹 Sweet Rose & Heart Tap",
      vibe: "Spark a genuine friendship",
      reaction: "A bright smile, personal greeting on stream, and warm Thai hospitality.",
    },
    {
      badge: "Lucky Star",
      title: "🦋 Lucky Star & Dance Celebration",
      vibe: "Energize the TOP-1919 stage",
      reaction: "Your name celebrated live with a joyful signature dance moment on @top1919s.",
    },
    {
      badge: "VIP Inner Circle",
      title: "🌌 Royal Galaxy & Lucky Patron",
      vibe: "An unforgettable VIP spotlight",
      reaction: "Grand stage thank-you at TOP-1919 plus a heartfelt personal reply in TikTok DM (@naomimouymumu).",
    },
  ],
  dmCta: "Message Dolly on TikTok (@naomimouymumu)",
  dmSub: "She reads & replies personally • All countries welcome",
  top1919Cta: "Follow & Support TOP-1919 (@top1919s)",
  coinCta: "Official TikTok Coins",
  shareTitle: "Share Dolly's Good-Luck Vibes Worldwide ✨",
  shareSubtitle: "One tap to share across TikTok, LINE, Facebook, X, Telegram & WhatsApp",
  shareBtn: "Share Portal",
  copiedBtn: "Link Copied!",
};

const QUICK_LOCALIZED_OVERRIDES: Partial<Record<SupportedLang, Partial<SupporterCopy>>> = {
  "zh-CN": {
    charmEyebrow: "泰国最温暖可爱的幸运女神",
    charmTitle: "甜美圆润、温柔治愈 — 让你一见倾心的泰国人气舞者",
    dmCta: "在 TikTok 私信 Dolly (@naomimouymumu) — 本人亲自回复 💬",
    top1919Cta: "关注并支持 TOP-1919 直播间 (@top1919s) 🎁",
    luckBtn: "✨ 给 Dolly 送出幸运爱心",
    giftTitle: "用一份随心的礼物，点亮 TOP-1919 舞台与 Dolly 的笑容",
    shareTitle: "一键分享给全球好友 ✨",
  },
  "zh-TW": {
    charmEyebrow: "泰國最溫暖可愛的幸運女神",
    charmTitle: "甜美圓潤、溫柔治癒 — 讓你一見傾心的泰國人氣舞者",
    dmCta: "在 TikTok 私訊 Dolly (@naomimouymumu) — 本人親自回覆 💬",
    top1919Cta: "追蹤並支持 TOP-1919 直播間 (@top1919s) 🎁",
    luckBtn: "✨ 送給 Dolly 幸運愛心",
    giftTitle: "用一份隨心的心意，點亮 TOP-1919 舞台與 Dolly 的笑容",
    shareTitle: "一鍵分享給全球好友 ✨",
  },
  ja: {
    charmEyebrow: "タイから届く癒やしの幸運チャーム",
    charmTitle: "ふんわり可愛くて温かい — 世界中が恋するタイの人気VJ",
    dmCta: "TikTokでDollyにDMを送る (@naomimouymumu) — 本人が返信 💬",
    top1919Cta: "TOP-1919 チャンネルを応援・フォロー (@top1919s) 🎁",
    luckBtn: "✨ Dollyにラッキーハートを送る",
    giftTitle: "心からの応援で TOP-1919 のステージを一緒に輝かせよう",
    shareTitle: "世界中の友達にシェア ✨",
  },
  ko: {
    charmEyebrow: "태국에서 온 사랑스러운 행운의 아이콘",
    charmTitle: "포근하고 사랑스러운 매력 — 전 세계 팬들이 사랑하는 댄스 VJ",
    dmCta: "틱톡에서 Dolly에게 DM 보내기 (@naomimouymumu) — 직접 답장 💬",
    top1919Cta: "TOP-1919 채널 팔로우 & 응원하기 (@top1919s) 🎁",
    luckBtn: "✨ Dolly에게 행운 하트 보내기",
    giftTitle: "기분 좋은 응원으로 TOP-1919 무대와 Dolly의 미소를 빛내주세요",
    shareTitle: "전 세계 친구들과 공유하기 ✨",
  },
  ar: {
    charmEyebrow: "تميمة الحظ الدافئة من تايلاند",
    charmTitle: "جمال دافئ وابتسامة ساحرة — تواصل مباشر مع دوللي",
    dmCta: "راسل دوللي مباشرة على تيك توك (@naomimouymumu) — ترد بنفسها 💬",
    top1919Cta: "تابع وادعم قناة TOP-1919 (@top1919s) 🎁",
    luckBtn: "✨ أرسل طاقة حظ سعيد لدوللي",
    giftTitle: "أضئ مسرح TOP-1919 وابتسامة دوللي بدعمك النابع من القلب",
    shareTitle: "شارك موقع دوللي مع العالم ✨",
  },
};

function getSupporterCopy(lang: SupportedLang): SupporterCopy {
  if (lang === "th") return THAI_COPY;
  const override = QUICK_LOCALIZED_OVERRIDES[lang];
  if (!override) return EN_COPY;
  return { ...EN_COPY, ...override };
}

interface BurstHeart {
  id: number;
  x: number;
  emoji: string;
}

export function PlatformWelcomeRibbon() {
  const { lang } = useLanguage();
  const copy = getSupporterCopy(lang);
  const source = useSyncExternalStore(
    subscribeNoop,
    detectTrafficSourceClient,
    getServerSource
  );

  return (
    <div className="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-6">
      <div className="glass-dolly-pill flex flex-col items-start justify-between gap-2.5 rounded-2xl border border-[#ff4d94]/30 px-4 py-2.5 sm:flex-row sm:items-center sm:rounded-full">
        <div className="flex items-center gap-2.5 text-xs text-[#ffe2f0]">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ff4d94]/25 text-[#ff7bb6]">
            <Globe2 className="h-3.5 w-3.5" />
          </span>
          <p className="leading-snug font-medium">
            {copy.sourceWelcome[source]}
          </p>
        </div>

        <a
          id="ribbon-dm-tiktok-cta"
          href={DOLLY_DIRECT_TIKTOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#ff4d94]/22 px-3 py-1 text-[11px] font-bold text-[#ffd6e9] transition-colors hover:bg-[#ff4d94] hover:text-white"
        >
          <MessageCircleHeart className="h-3.5 w-3.5" />
          <span>@naomimouymumu</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}

export function DollySupporterExperience() {
  const { lang } = useLanguage();
  const copy = getSupporterCopy(lang);

  const personalLuckCount = useSyncExternalStore(
    subscribeLuck,
    getLuckSnapshot,
    getServerLuckSnapshot
  );

  const [bursts, setBursts] = useState<BurstHeart[]>([]);
  const [justShared, setJustShared] = useState(false);

  const communityLuckTotal = 28490 + personalLuckCount;
  const hasSentLuck = personalLuckCount > 0;

  const handleSendLuck = () => {
    const next = personalLuckCount + 1;
    try {
      window.localStorage.setItem(LUCK_STORAGE_KEY, String(next));
    } catch {
      // Ignore
    }
    window.dispatchEvent(new Event(LUCK_EVENT));

    const emojis = ["💕", "✨", "🍀", "🌹", "🦋", "💖"];
    const created: BurstHeart[] = Array.from({ length: 5 }, (_, i) => ({
      id: Date.now() + i,
      x: (i - 2) * 26 + Math.round((Math.random() - 0.5) * 16),
      emoji: emojis[(next + i) % emojis.length],
    }));
    setBursts((prev) => [...prev.slice(-10), ...created]);
    window.setTimeout(() => {
      setBursts((prev) =>
        prev.filter((item) => !created.some((c) => c.id === item.id))
      );
    }, 1100);
  };

  const shareUrl = "https://vj-dolly.vercel.app";
  const shareText =
    lang === "th"
      ? "มาทำความรู้จัก VJ Dolly (@naomimouymumu) & TOP-1919 วีเจสายเต้นน่ารักอบอุ่น ทักคุยใน TikTok ดอลลี่ตอบเอง! ✨💕"
      : "Meet VJ Dolly (@naomimouymumu) & TOP-1919 — Thailand's warmest curvy Dance VJ! DM her on TikTok or join LIVE ✨💕";

  const handleNativeShare = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "VJ Dolly Official Portal (@naomimouymumu)",
          text: shareText,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setJustShared(true);
      window.setTimeout(() => setJustShared(false), 2400);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setJustShared(true);
        window.setTimeout(() => setJustShared(false), 2400);
      } catch {
        // Ignore clipboard failure
      }
    }
  };

  return (
    <section
      id="supporter-circle"
      className="mx-auto mt-16 w-full max-w-6xl space-y-8 px-4 sm:mt-22 sm:px-6"
    >
      {/* 1. Warm, Curvy & Radiant Lucky Charm Story + Interactive Good-Luck Spark */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.18 }}
        transition={{ duration: 0.55 }}
        className="glass-dolly relative overflow-hidden rounded-[34px] p-6 sm:p-9"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(255,77,148,0.68) 0%, rgba(255,182,217,0.18) 55%, transparent 72%)",
          }}
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/35 bg-[#ff4d94]/14 px-3.5 py-1 text-[11px] font-bold tracking-[0.18em] text-[#ffd6e9] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#ff4d94]" />
              <span>{copy.charmEyebrow}</span>
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[#fff5f9] sm:text-4xl">
              {copy.charmTitle}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#d9c7d2] sm:text-base">
              {copy.charmSubtitle}
            </p>
          </div>

          {/* Interactive Good-Luck Heartbeat Trigger */}
          <div className="relative flex flex-col items-start lg:items-end">
            <div className="relative">
              <AnimatePresence>
                {bursts.map((b) => (
                  <motion.span
                    key={b.id}
                    initial={{ opacity: 1, y: 0, x: b.x, scale: 0.7 }}
                    animate={{ opacity: 0, y: -72, x: b.x * 1.4, scale: 1.35 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.95, ease: "easeOut" }}
                    className="pointer-events-none absolute -top-2 left-1/2 z-20 text-lg select-none"
                  >
                    {b.emoji}
                  </motion.span>
                ))}
              </AnimatePresence>

              <motion.button
                id="send-good-luck-spark-btn"
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleSendLuck}
                className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-xs font-extrabold shadow-[0_14px_38px_-8px_rgba(255,46,136,0.85)] sm:text-sm"
              >
                <Heart className="h-4 w-4 fill-white text-white" />
                <span>{hasSentLuck ? copy.luckBtnSent : copy.luckBtn}</span>
              </motion.button>
            </div>
            <p className="tabular-nums mt-2 text-xs text-[#cbb6c2]">
              <strong className="font-bold text-[#ffb6d9]">
                {communityLuckTotal.toLocaleString()}
              </strong>{" "}
              {copy.luckCounterLabel}
            </p>
          </div>
        </div>

        {/* Heartfelt Personal Thank-You Revealed After Tapping */}
        <AnimatePresence>
          {hasSentLuck && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: "auto", marginTop: 18 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              className="overflow-hidden"
            >
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#ff4d94]/45 bg-gradient-to-r from-[#ff4d94]/22 via-[#ff2e88]/12 to-[#16101e]/90 p-4 sm:flex-row sm:items-center">
                <p className="text-xs leading-relaxed font-medium text-[#fff5f9] sm:text-sm">
                  {copy.luckSecretNote}
                </p>
                <a
                  href={DOLLY_DIRECT_TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#120d19] transition-transform hover:scale-[1.03]"
                >
                  <MessageCircleHeart className="h-3.5 w-3.5 text-[#ff2e88]" />
                  <span>TikTok DM</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3 Warmth & Lucky-Charm Pillars */}
        <div className="relative mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          {copy.pillars.map((pillar) => (
            <div
              key={pillar.title}
              className="glass-card-interactive rounded-2xl border border-[#ffb6d9]/16 bg-[#130e1a]/80 p-5"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff4d94]/16 text-xl">
                {pillar.emoji}
              </span>
              <h3 className="mt-3.5 font-[family-name:var(--font-display)] text-base font-bold text-[#fff5f9]">
                {pillar.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#cbb6c2] sm:text-sm">
                {pillar.desc}
              </p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* 2. TOP-1919 Voluntary Gift Magic & Direct Personal TikTok DM Funnel */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.16 }}
        transition={{ duration: 0.55 }}
        className="relative overflow-hidden rounded-[34px] border border-[#ff4d94]/30 bg-gradient-to-br from-[#191024]/95 via-[#110c17]/95 to-[#1c0f1d]/95 p-6 shadow-[0_28px_75px_-24px_rgba(255,46,136,0.42)] sm:p-9"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.22em] text-[#ff7bb6] uppercase">
              <Crown className="h-3.5 w-3.5 text-[#ffb6d9]" />
              <span>{copy.giftEyebrow}</span>
            </p>
            <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9] sm:text-3xl">
              {copy.giftTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#cbb6c2]">
              {copy.giftSubtitle}
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#ffb6d9]/25 bg-[#ff4d94]/14 px-3.5 py-1.5 text-[11px] font-semibold text-[#ffd6e9]">
            <Star className="h-3.5 w-3.5 fill-[#ffb6d9] text-[#ffb6d9]" />
            <span>@top1919s • @naomimouymumu</span>
          </span>
        </div>

        {/* 3 Joyful, Zero-Pressure Gift Tiers */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {copy.tiers.map((tier, idx) => (
            <div
              key={tier.title}
              className={`glass-card-interactive relative flex flex-col justify-between rounded-2xl border p-5 ${
                idx === 2
                  ? "border-[#ff4d94]/50 bg-gradient-to-b from-[#ff4d94]/18 via-[#181022]/90 to-[#120d19]/90"
                  : "border-[#ffb6d9]/16 bg-[#140f1c]/85"
              }`}
            >
              <div>
                <span className="inline-flex rounded-full border border-[#ffb6d9]/25 bg-[#ff4d94]/16 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#ffd6e9] uppercase">
                  {tier.badge}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#fff5f9]">
                  {tier.title}
                </h3>
                <p className="mt-1 text-xs font-semibold text-[#ff8dbd]">
                  {tier.vibe}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-[#d9c7d2]">
                  {tier.reaction}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-[#b6a3ae]">{copy.giftNote}</p>

        {/* High-Conversion Voluntary Support & Personal DM Action Bar */}
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-12">
          <a
            id="supporter-dm-dolly-cta"
            href={DOLLY_DIRECT_TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-dolly-primary flex items-center justify-between gap-3 rounded-2xl px-5 py-4 shadow-[0_14px_36px_-8px_rgba(255,46,136,0.82)] md:col-span-5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <MessageCircleHeart className="h-5 w-5 shrink-0" />
              <div className="min-w-0 text-left">
                <p className="truncate text-sm font-extrabold">{copy.dmCta}</p>
                <p className="truncate text-[11px] text-white/85">
                  {copy.dmSub}
                </p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0" />
          </a>

          <a
            id="supporter-top1919-cta"
            href={TOP1919_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-card-interactive flex items-center justify-between gap-3 rounded-2xl border border-[#ffb6d9]/28 bg-[#181222]/90 px-5 py-4 text-[#fff5f9] hover:border-[#ff4d94] hover:bg-[#ff4d94]/16 md:col-span-4"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Gift className="h-5 w-5 shrink-0 text-[#ff4d94]" />
              <span className="truncate text-xs font-bold sm:text-sm">
                {copy.top1919Cta}
              </span>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-[#ffb6d9]" />
          </a>

          <a
            id="supporter-coins-cta"
            href={COIN_RECHARGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-card-interactive flex items-center justify-between gap-3 rounded-2xl border border-amber-300/30 bg-amber-400/10 px-5 py-4 text-amber-100 hover:border-amber-300/70 hover:bg-amber-400/20 md:col-span-3"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Coins className="h-5 w-5 shrink-0 text-amber-300" />
              <span className="truncate text-xs font-bold sm:text-sm">
                {copy.coinCta}
              </span>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-amber-200" />
          </a>
        </div>
      </motion.div>

      {/* 3. Viral 1-Tap Global Share Bar (Works across Every Platform & Device) */}
      <div className="glass-dolly flex flex-col items-start justify-between gap-4 rounded-[28px] p-5 sm:flex-row sm:items-center sm:px-7">
        <div>
          <p className="font-[family-name:var(--font-display)] text-base font-bold text-[#fff5f9]">
            {copy.shareTitle}
          </p>
          <p className="mt-0.5 text-xs text-[#cbb6c2]">{copy.shareSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="viral-share-portal-btn"
            type="button"
            onClick={() => void handleNativeShare()}
            className="btn-dolly-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
          >
            {justShared ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>{copy.copiedBtn}</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>{copy.shareBtn}</span>
              </>
            )}
          </button>

          <a
            href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[#06C755]/45 bg-[#06C755]/16 px-3.5 py-2 text-xs font-bold text-[#86efac] transition-colors hover:bg-[#06C755] hover:text-white"
          >
            LINE
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[#1877F2]/45 bg-[#1877F2]/16 px-3.5 py-2 text-xs font-bold text-[#93c5fd] transition-colors hover:bg-[#1877F2] hover:text-white"
          >
            Facebook
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-white hover:text-black"
          >
            X
          </a>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-[#2AABEE]/45 bg-[#2AABEE]/16 px-3.5 py-2 text-xs font-bold text-[#bae6fd] transition-colors hover:bg-[#2AABEE] hover:text-white"
          >
            Telegram
          </a>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-emerald-400/45 bg-emerald-500/16 px-3.5 py-2 text-xs font-bold text-emerald-200 transition-colors hover:bg-emerald-500 hover:text-white"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
