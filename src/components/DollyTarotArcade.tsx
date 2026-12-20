"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ExternalLink,
  Heart,
  Music2,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
} from "lucide-react";
import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import { DOLLY_FLOW_MUSIC_URL, DOLLY_MUSIC_TOGGLE_EVENT } from "@/lib/audio";

const DOLLY_DIRECT_TIKTOK_URL =
  "https://www.tiktok.com/@naomimouymumu?_r=1&_t=ZS-9CNbhwWcdVJ";
const TOP1919_CHANNEL_URL = `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`;

const SONG_HEART_KEY = "vj_dolly_pinned_song_hearts_v1";
const EVENT_MISSIONS_KEY = "vj_dolly_fan_event_missions_v1";
const ARCADE_SYNC_EVENT = "vj-dolly-arcade-sync";

function subscribeArcade(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(ARCADE_SYNC_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(ARCADE_SYNC_EVENT, cb);
  };
}

function getSongHeartsSnapshot(): number {
  try {
    const n = Number(window.localStorage.getItem(SONG_HEART_KEY));
    if (Number.isFinite(n) && n > 0) return n;
  } catch {
    // Ignore
  }
  return 0;
}

function getMissionsRawSnapshot(): string {
  try {
    return window.localStorage.getItem(EVENT_MISSIONS_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

interface TarotCard {
  id: string;
  numeral: string;
  symbol: string;
  nameTh: string;
  nameEn: string;
  score: number;
  luckyColorTh: string;
  luckyColorEn: string;
  luckyNumber: string;
  luckyGiftTh: string;
  luckyGiftEn: string;
  loveTh: string;
  loveEn: string;
  wealthTh: string;
  wealthEn: string;
  dollyNoteTh: string;
  dollyNoteEn: string;
}

const TAROT_DECK: TarotCard[] = [
  {
    id: "the-sun",
    numeral: "XIX",
    symbol: "☀️",
    nameTh: "The Sun — ดวงอาทิตย์แห่งความโชคดี",
    nameEn: "The Sun — Radiance & Fortune",
    score: 99,
    luckyColorTh: "ทองแชมเปญ / แดงกุหลาบ",
    luckyColorEn: "Champagne Gold & Rose",
    luckyNumber: "19",
    luckyGiftTh: "🦁 TikTok Lion (สิงโตทองคำ)",
    luckyGiftEn: "🦁 TikTok Lion",
    loveTh: "เสน่ห์เปล่งประกายสุดขีด มีเกณฑ์ได้รับข้อความอบอุ่นหรือคนใจดีเข้ามาทำให้ยิ้มกว้างทั้งวัน",
    loveEn: "Magnetic warmth surrounds you — expect a heartfelt message or joyful encounter today.",
    wealthTh: "ข่าวดีเรื่องงานและการเงินกำลังเข้ามา สิ่งที่ลงแรงไว้จะออกดอกออกผลอย่างงดงาม",
    wealthEn: "Clear momentum in work and finances; bold positive moves pay off quickly.",
    dollyNoteTh: "วันนี้ดวงคุณสว่างเหมือนแสงบนเวทีเลยค่ะ อย่าลืมแวะมาทักดอลลี่ใน TikTok นะ จะได้เฮงคูณสอง!",
    dollyNoteEn: "Your energy shines brightest today — drop a hello to Dolly on TikTok to double the luck!",
  },
  {
    id: "the-empress",
    numeral: "III",
    symbol: "🌹",
    nameTh: "The Empress — ราชินีแห่งความมั่งคั่งและเสน่ห์",
    nameEn: "The Empress — Abundance & Warmth",
    score: 97,
    luckyColorTh: "ชมพูโรสโกลด์ / ครีมมุก",
    luckyColorEn: "Velvet Rose & Pearl",
    luckyNumber: "03",
    luckyGiftTh: "🌹 TikTok Rose (ดอกกุหลาบประจำตัว)",
    luckyGiftEn: "🌹 Signature TikTok Rose",
    loveTh: "ความอบอุ่นและความจริงใจดึงดูดคนพิเศษเข้ามาแบบไม่ต้องพยายาม เต็มไปด้วยความสบายใจ",
    loveEn: "Sincere warmth draws admiration effortlessly; cozy and affectionate vibes all day.",
    wealthTh: "ดวงอุปถัมภ์เด่น มีโอกาสได้รับของขวัญ โบนัส หรือไอเดียสร้างรายได้แบบไม่คาดคิด",
    wealthEn: "Abundance flows easily — a pleasant financial surprise or generous gesture is near.",
    dollyNoteTh: "ไพ่ประจำตัวสายละมุนเลยใบนี้! ขอให้วันนี้มีแต่เรื่องน่ารักๆ เข้ามาหานะคะ 🌹",
    dollyNoteEn: "Pure cozy elegance! Wishing you soft, lucky, unforgettable moments today 🌹",
  },
  {
    id: "the-star",
    numeral: "XVII",
    symbol: "✨",
    nameTh: "The Star — ดาวนำโชคแห่งความหวัง",
    nameEn: "The Star — Guiding Lucky Star",
    score: 96,
    luckyColorTh: "น้ำเงินไพลิน / เงินประกายดาว",
    luckyColorEn: "Sapphire & Starlight Silver",
    luckyNumber: "17",
    luckyGiftTh: "🌌 TikTok Universe (จักรวาล)",
    luckyGiftEn: "🌌 TikTok Universe",
    loveTh: "ความสัมพันธ์ที่ห่างไกลหรือเพิ่งเริ่มต้นจะค่อยๆ ชัดเจนและหวานขึ้นอย่างน่าประหลาดใจ",
    loveEn: "A fresh or long-distance connection brightens with genuine sincerity and joy.",
    wealthTh: "โอกาสใหม่ที่รอคอยกำลังเปิดประตู จงเชื่อในสัญชาตญาณและกล้าก้าวไปข้างหน้า",
    wealthEn: "A long-awaited opportunity opens up — trust your intuition and step forward.",
    dollyNoteTh: "คุณคือดาวนำโชคของใครบางคน (รวมถึงดอลลี่ด้วยนะ!) ขอให้สมหวังในสิ่งที่อธิษฐานค่ะ ✨",
    dollyNoteEn: "You are someone's lucky star today (including Dolly's!) — make a bright wish ✨",
  },
  {
    id: "wheel-of-fortune",
    numeral: "X",
    symbol: "🎡",
    nameTh: "Wheel of Fortune — กงล้อโชคชะตาขาขึ้น",
    nameEn: "Wheel of Fortune — Turning Luck",
    score: 95,
    luckyColorTh: "ทองอำพัน / ม่วงเข้ม",
    luckyColorEn: "Amber Gold & Deep Plum",
    luckyNumber: "10",
    luckyGiftTh: "🏰 Fantasy Castle (ปราสาทในฝัน)",
    luckyGiftEn: "🏰 Fantasy Castle",
    loveTh: "โชคชะตากำลังเหวี่ยงคนถูกใจหรือช่วงเวลาโรแมนติกมาให้แบบบังเอิญอย่างสวยงาม",
    loveEn: "Serendipity is active — an unexpected chat or smile could spark something wonderful.",
    wealthTh: "จังหวะพลิกผันไปในทางที่ดีขึ้นอย่างรวดเร็ว โชคลาภจากการเสี่ยงเบาๆ หรือลูกค้าใหม่โดดเด่น",
    wealthEn: "Momentum turns decisively in your favor — welcome fresh offers and lucky timing.",
    dollyNoteTh: "วงล้อแห่งโชคกำลังหมุนเข้าข้างคุณแล้ว! แวะมาจอยห้องไลฟ์ TOP-1919 รับพลังเฮงกันนะคะ",
    dollyNoteEn: "The wheel of fortune spins in your favor — bring that lucky aura into TOP-1919 LIVE!",
  },
  {
    id: "the-lovers",
    numeral: "VI",
    symbol: "💖",
    nameTh: "The Lovers — แรงดึงดูดใจและมิตรภาพแสนหวาน",
    nameEn: "The Lovers — Magnetic Harmony",
    score: 94,
    luckyColorTh: "ชมพูกลีบกุหลาบ / ขาวงาช้าง",
    luckyColorEn: "Petal Pink & Ivory",
    luckyNumber: "06",
    luckyGiftTh: "🌹 TikTok Rose (ดอกกุหลาบ)",
    luckyGiftEn: "🌹 Signature TikTok Rose",
    loveTh: "เคมีเข้ากันดีมากเป็นพิเศษ หากอยากทักใครหรือเปิดใจคุย วันนี้คือจังหวะทองเลยค่ะ",
    loveEn: "Chemistry and warmth peak today — the perfect moment to send that first hello.",
    wealthTh: "การร่วมมือกับเพื่อนหรือพาร์ตเนอร์จะนำพาความสำเร็จและผลลัพธ์ที่เกินคาด",
    wealthEn: "Partnerships and teamwork shine — great synergy unlocks smooth rewards.",
    dollyNoteTh: "ถ้ากำลังลังเลว่าจะทักดอลลี่ใน TikTok ดีไหม ไพ่ใบนี้บอกว่าทักเลย ดอลลี่รอตอบอยู่น้า 💕",
    dollyNoteEn: "Thinking of saying hi to Dolly on TikTok? Consider this card your sign 💕",
  },
  {
    id: "the-world",
    numeral: "XXI",
    symbol: "🌍",
    nameTh: "The World — ความสำเร็จสมบูรณ์แบบไร้พรมแดน",
    nameEn: "The World — Global Triumph",
    score: 98,
    luckyColorTh: "เขียวมรกต / ทองหรู",
    luckyColorEn: "Emerald & Champagne Gold",
    luckyNumber: "21",
    luckyGiftTh: "🌌 TikTok Universe (จักรวาล)",
    luckyGiftEn: "🌌 TikTok Universe",
    loveTh: "ความรักและการเชื่อมต่อข้ามพรมแดนราบรื่น ได้เจอเพื่อนใหม่ที่เข้าใจกันจากต่างแดน",
    loveEn: "Cross-border friendships and warm global connections blossom effortlessly today.",
    wealthTh: "ปิดจ๊อบสำคัญได้สวยงาม มีเกณฑ์ขยายโอกาสไปต่างประเทศหรือรับรางวัลใหญ่",
    wealthEn: "A major milestone completes smoothly — international opportunities sparkle.",
    dollyNoteTh: "ไม่ว่าจะอยู่ประเทศไหน ดอลลี่ส่งพลังความสำเร็จจากประเทศไทยไปให้เต็มร้อยเลยค่ะ 🌍",
    dollyNoteEn: "No matter which country you're in, Dolly sends 100% golden luck from Thailand 🌍",
  },
  {
    id: "strength",
    numeral: "VIII",
    symbol: "🦁",
    nameTh: "Strength — พลังความอ่อนโยนที่ชนะทุกสิ่ง",
    nameEn: "Strength — Gentle Lion Heart",
    score: 93,
    luckyColorTh: "ทองสิงโต / ส้มอุ่น",
    luckyColorEn: "Lion Gold & Warm Amber",
    luckyNumber: "08",
    luckyGiftTh: "🦁 TikTok Lion (สิงโตทองคำ)",
    luckyGiftEn: "🦁 TikTok Lion",
    loveTh: "ความใจเย็นและรอยยิ้มที่อบอุ่นของคุณชนะใจคนรอบข้างได้แบบอยู่หมัด",
    loveEn: "Your calm confidence and kind smile win hearts effortlessly today.",
    wealthTh: "อุปสรรคที่เคยติดขัดจะคลี่คลายด้วยไหวพริบและความนิ่งของคุณเอง",
    wealthEn: "Any stubborn challenge melts away thanks to your poised, steady confidence.",
    dollyNoteTh: "ไพ่สิงโตใจดีมาแล้ว! แข็งแกร่งแต่ก็อบอุ่นเหมือนพี่ๆ ใจดีที่เชียร์ดอลลี่เสมอเลยค่ะ 🦁",
    dollyNoteEn: "The gentle Lion card! Strong, generous, and deeply warm-hearted 🦁",
  },
  {
    id: "ace-of-cups",
    numeral: "I",
    symbol: "🥂",
    nameTh: "Ace of Cups — หัวใจเปี่ยมสุขและข่าวดีชื่นใจ",
    nameEn: "Ace of Cups — Overflowing Joy",
    score: 92,
    luckyColorTh: "ฟ้ามุก / ชมพูอ่อน",
    luckyColorEn: "Pearl Blue & Soft Blush",
    luckyNumber: "01",
    luckyGiftTh: "🌹 TikTok Rose (ดอกกุหลาบ)",
    luckyGiftEn: "🌹 Signature TikTok Rose",
    loveTh: "เริ่มต้นบทใหม่ของความรู้สึกดีๆ เต็มไปด้วยเสียงหัวเราะและความสบายใจ",
    loveEn: "A refreshing wave of happiness, laughter, and emotional warmth fills your day.",
    wealthTh: "ไอเดียสร้างสรรค์ไหลลื่น ทำสิ่งใดด้วยความรักจะดึงดูดผลตอบแทนที่ดีตามมา",
    wealthEn: "Creative inspiration flows freely — passion projects attract rewarding support.",
    dollyNoteTh: "ขอให้วันนี้มีเรื่องให้ยิ้มแก้มปริทั้งวันเลยนะคะ ฟังเพลง Dolly ไปด้วยยิ่งอารมณ์ดี!",
    dollyNoteEn: "May your day overflow with sweet smiles — put on Dolly's playlist for extra glow!",
  },
];

function getZodiacFromBirthday(dateStr: string, isThai: boolean): string | null {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return null;
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!month || !day || month < 1 || month > 12) return null;

  const md = month * 100 + day;
  const ranges: Array<{ end: number; th: string; en: string }> = [
    { end: 119, th: "♑ ราศีมังกร", en: "♑ Capricorn" },
    { end: 218, th: "♒ ราศีกุมภ์", en: "♒ Aquarius" },
    { end: 320, th: "♓ ราศีมีน", en: "♓ Pisces" },
    { end: 419, th: "♈ ราศีเมษ", en: "♈ Aries" },
    { end: 520, th: "♉ ราศีพฤษภ", en: "♉ Taurus" },
    { end: 620, th: "♊ ราศีเมถุน", en: "♊ Gemini" },
    { end: 722, th: "♋ ราศีกรกฎ", en: "♋ Cancer" },
    { end: 822, th: "♌ ราศีสิงห์", en: "♌ Leo" },
    { end: 922, th: "♍ ราศีกันย์", en: "♍ Virgo" },
    { end: 1022, th: "♎ ราศีตุลย์", en: "♎ Libra" },
    { end: 1121, th: "♏ ราศีพิจิก", en: "♏ Scorpio" },
    { end: 1221, th: "♐ ราศีธนู", en: "♐ Sagittarius" },
    { end: 1231, th: "♑ ราศีมังกร", en: "♑ Capricorn" },
  ];

  const found = ranges.find((r) => md <= r.end) ?? ranges[0];
  return isThai ? found.th : found.en;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

type MissionKey = "song" | "tarot" | "tiktok" | "top1919";

export function DollyTarotArcade() {
  const { lang } = useLanguage();
  const isThai = lang === "th";

  const [birthday, setBirthday] = useState("");
  const [shuffleRound, setShuffleRound] = useState(0);
  const [pickedSlot, setPickedSlot] = useState<number | null>(null);
  const [sharedFortune, setSharedFortune] = useState(false);
  const [songBurst, setSongBurst] = useState<number[]>([]);

  const personalSongHearts = useSyncExternalStore(
    subscribeArcade,
    getSongHeartsSnapshot,
    () => 0
  );
  const missionsRaw = useSyncExternalStore(
    subscribeArcade,
    getMissionsRawSnapshot,
    () => "{}"
  );

  const completedMissions = useMemo<Partial<Record<MissionKey, boolean>>>(() => {
    try {
      return JSON.parse(missionsRaw) as Partial<Record<MissionKey, boolean>>;
    } catch {
      return {};
    }
  }, [missionsRaw]);

  const markMissionDone = (key: MissionKey) => {
    if (completedMissions[key]) return;
    const next = { ...completedMissions, [key]: true };
    try {
      window.localStorage.setItem(EVENT_MISSIONS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    window.dispatchEvent(new Event(ARCADE_SYNC_EVENT));
  };

  // Deal 3 distinct cards based on today's date + optional birthday + shuffleRound
  const dealtCards = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const seed = hashSeed(`${today}|${birthday || "guest"}|${shuffleRound}`);
    const pool = [...TAROT_DECK];
    const picked: TarotCard[] = [];
    for (let i = 0; i < 3; i += 1) {
      const idx = (seed + i * 7) % pool.length;
      picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
  }, [birthday, shuffleRound]);

  const revealedCard = pickedSlot !== null ? dealtCards[pickedSlot] : null;
  const zodiacLabel = birthday ? getZodiacFromBirthday(birthday, isThai) : null;

  const handleFlipCard = (slotIndex: number) => {
    setPickedSlot(slotIndex);
    markMissionDone("tarot");
  };

  const handleShuffleAgain = () => {
    setPickedSlot(null);
    setShuffleRound((r) => r + 1);
  };

  const handleHeartPinnedSong = () => {
    const next = personalSongHearts + 1;
    try {
      window.localStorage.setItem(SONG_HEART_KEY, String(next));
    } catch {
      // Ignore
    }
    markMissionDone("song");
    window.dispatchEvent(new Event(ARCADE_SYNC_EVENT));

    const id = Date.now();
    setSongBurst((prev) => [...prev.slice(-5), id]);
    window.setTimeout(() => {
      setSongBurst((prev) => prev.filter((item) => item !== id));
    }, 850);
  };

  const handleShareFortune = async () => {
    if (!revealedCard) return;
    const text = isThai
      ? `🔮 วันนี้ฉันเปิดไพ่ทาโรต์ที่เว็บ VJ Dolly ได้ใบ "${revealedCard.nameTh}" (ความเฮง ${revealedCard.score}%) — ลองมาเปิดไพ่กันที่ https://vj-dolly.vercel.app`
      : `🔮 Today I drew "${revealedCard.nameEn}" (${revealedCard.score}% Luck!) on VJ Dolly's Tarot Lounge — Try yours at https://vj-dolly.vercel.app`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "VJ Dolly Daily Tarot",
          text,
          url: "https://vj-dolly.vercel.app",
        });
        return;
      }
      await navigator.clipboard.writeText(text);
      setSharedFortune(true);
      window.setTimeout(() => setSharedFortune(false), 2200);
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setSharedFortune(true);
        window.setTimeout(() => setSharedFortune(false), 2200);
      } catch {
        // Ignore
      }
    }
  };

  const missionKeys: MissionKey[] = ["song", "tarot", "tiktok", "top1919"];
  const completedCount = missionKeys.filter((k) => completedMissions[k]).length;
  const allCompleted = completedCount === missionKeys.length;
  const totalSongHearts = 14820 + personalSongHearts;

  return (
    <section
      id="arcade"
      className="mx-auto mt-20 w-full max-w-6xl px-4 sm:mt-28 sm:px-6"
    >
      {/* Clean Editorial Header */}
      <div className="mb-8 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#d9a679] uppercase">
            INTERACTIVE TAROT LOUNGE &amp; FAN EVENT
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#faf6f8] sm:text-4xl">
            {isThai
              ? "เปิดไพ่ทาโรต์ดูดวง & อีเวนต์กดใจเพลง Dolly"
              : "Daily Tarot Fortune & Pinned Song Event"}
          </h2>
        </div>
        <p className="max-w-md text-sm text-[#a699a1]">
          {isThai
            ? "เลือกไพ่ประจำวันเช็กดวงความรัก-โชคลาภ พร้อมร่วมภารกิจกดใจเพลงปักหมุดรับบัตร Lucky Star VIP"
            : "Draw your daily Tarot card for love & fortune insights, and complete 4 quick fan missions to unlock your VIP Lucky Pass."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT (7 cols): Luxury Tarot & Birthday Fortune Game */}
        <div
          id="tarot-game"
          className="editorial-card flex flex-col justify-between rounded-[28px] p-6 sm:p-7 lg:col-span-7"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#faf6f8]">
                  {isThai
                    ? "🔮 ไพ่ทาโรต์นำโชคประจำวัน"
                    : "🔮 Dolly's Daily Tarot Reading"}
                </h3>
                <p className="mt-1 text-xs text-[#9b8f96]">
                  {isThai
                    ? "ตั้งจิตอธิษฐานแล้วแตะเลือกไพ่ 1 ใบ (ใส่วันเกิดเพื่อดูราศีร่วมได้)"
                    : "Focus on your wish and tap 1 of the 3 cards (birthday optional)."}
                </p>
              </div>

              {/* Optional Birthday Input */}
              <div className="flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#d9a679]" />
                <input
                  id="tarot-birthday-input"
                  type="date"
                  value={birthday}
                  onChange={(e) => {
                    setBirthday(e.target.value);
                    setPickedSlot(null);
                  }}
                  aria-label={isThai ? "วันเดือนปีเกิด" : "Birthday"}
                  className="bg-transparent text-xs text-[#e7dde2] focus:outline-none [color-scheme:dark]"
                />
              </div>
            </div>

            {zodiacLabel && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#d9a679]/28 bg-[#d9a679]/10 px-3 py-1 text-[11px] font-semibold text-[#f3d4b4]">
                <Sparkles className="h-3 w-3" />
                <span>
                  {isThai ? "ราศีของคุณ:" : "Your Zodiac:"} {zodiacLabel}
                </span>
              </p>
            )}

            {/* 3 Interactive Gold-Foil Tarot Cards */}
            <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-5">
              {dealtCards.map((card, idx) => {
                const isSelected = pickedSlot === idx;
                const isDimmed = pickedSlot !== null && !isSelected;

                return (
                  <motion.button
                    key={`${card.id}-${shuffleRound}-${idx}`}
                    id={`tarot-card-slot-${idx + 1}`}
                    type="button"
                    whileHover={pickedSlot === null ? { y: -6 } : undefined}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleFlipCard(idx)}
                    className={`group relative aspect-[2/3] w-full overflow-hidden rounded-[18px] border text-left transition-all duration-300 sm:rounded-[22px] ${
                      isSelected
                        ? "border-[#d9a679] shadow-[0_18px_40px_-14px_rgba(217,166,121,0.45)]"
                        : isDimmed
                          ? "border-white/8 opacity-45 hover:opacity-75"
                          : "border-white/15 hover:border-[#d9a679]/65"
                    }`}
                  >
                    {isSelected ? (
                      <motion.div
                        initial={{ rotateY: 90, opacity: 0.3 }}
                        animate={{ rotateY: 0, opacity: 1 }}
                        transition={{ duration: 0.4 }}
                        className="flex h-full w-full flex-col items-center justify-between bg-gradient-to-b from-[#1a1522] via-[#120e18] to-[#1a121c] p-3 text-center sm:p-4"
                      >
                        <span className="font-mono text-[10px] tracking-[0.22em] text-[#d9a679]">
                          {card.numeral}
                        </span>
                        <div className="flex flex-col items-center gap-1.5">
                          <span className="text-3xl sm:text-4xl">
                            {card.symbol}
                          </span>
                          <p className="line-clamp-2 text-[11px] leading-tight font-bold text-[#faf6f8] sm:text-xs">
                            {isThai
                              ? card.nameTh.split(" — ")[0]
                              : card.nameEn.split(" — ")[0]}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#e85d8a]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#f3c4d5]">
                          {card.score}% Luck
                        </span>
                      </motion.div>
                    ) : (
                      <div className="relative h-full w-full bg-[#0a090d]">
                        <Image
                          src={withBasePath("/tarot/card-back.jpg")}
                          alt={`Tarot card ${idx + 1}`}
                          fill
                          sizes="(max-width: 768px) 30vw, 180px"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center">
                          <span className="rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-medium text-[#d9a679] backdrop-blur-sm">
                            {isThai ? `ไพ่ใบที่ ${idx + 1}` : `Card ${idx + 1}`}
                          </span>
                        </div>
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Revealed Tarot Interpretation Panel */}
            <AnimatePresence mode="wait">
              {revealedCard ? (
                <motion.div
                  key={revealedCard.id}
                  id="tarot-reading-result"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mt-6 rounded-2xl border border-[#d9a679]/25 bg-white/[0.025] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-[#d9a679] uppercase">
                        {revealedCard.numeral} ·{" "}
                        {isThai ? "คำทำนายของคุณวันนี้" : "Your Daily Reading"}
                      </p>
                      <h4 className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-[#faf6f8]">
                        {revealedCard.symbol}{" "}
                        {isThai ? revealedCard.nameTh : revealedCard.nameEn}
                      </h4>
                    </div>
                    <span className="rounded-full bg-[#d9a679]/18 px-3 py-1 text-xs font-bold text-[#f3d4b4]">
                      {isThai
                        ? `ความเฮง ${revealedCard.score}%`
                        : `${revealedCard.score}% Luck`}
                    </span>
                  </div>

                  {/* Quick Lucky Stats */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-white/8 bg-black/25 px-2 py-2">
                      <p className="text-[10px] text-[#9b8f96]">
                        {isThai ? "สีมงคล" : "Lucky Color"}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-semibold text-[#faf6f8]">
                        {isThai
                          ? revealedCard.luckyColorTh
                          : revealedCard.luckyColorEn}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/8 bg-black/25 px-2 py-2">
                      <p className="text-[10px] text-[#9b8f96]">
                        {isThai ? "เลขนำโชค" : "Lucky No."}
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[#d9a679]">
                        {revealedCard.luckyNumber}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/8 bg-black/25 px-2 py-2">
                      <p className="text-[10px] text-[#9b8f96]">
                        {isThai ? "ของขวัญเสริมดวง" : "Lucky Gift"}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-semibold text-[#f3c4d5]">
                        {isThai
                          ? revealedCard.luckyGiftTh
                          : revealedCard.luckyGiftEn}
                      </p>
                    </div>
                  </div>

                  {/* Detailed Meaning */}
                  <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#cfc4ca]">
                    <p>
                      <strong className="text-[#f3c4d5]">
                        {isThai ? "💖 ความรัก & เสน่ห์:" : "💖 Love & Charm:"}
                      </strong>{" "}
                      {isThai ? revealedCard.loveTh : revealedCard.loveEn}
                    </p>
                    <p>
                      <strong className="text-[#d9a679]">
                        {isThai
                          ? "💰 การงาน & โชคลาภ:"
                          : "💰 Wealth & Fortune:"}
                      </strong>{" "}
                      {isThai ? revealedCard.wealthTh : revealedCard.wealthEn}
                    </p>
                    <p className="rounded-xl border border-[#e85d8a]/25 bg-[#e85d8a]/10 px-3.5 py-2.5 text-[#faf6f8]">
                      <strong>
                        {isThai
                          ? "✨ ข้อความจากดอลลี่:"
                          : "✨ Dolly's Whisper:"}
                      </strong>{" "}
                      {isThai
                        ? revealedCard.dollyNoteTh
                        : revealedCard.dollyNoteEn}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      id="tarot-shuffle-btn"
                      type="button"
                      onClick={handleShuffleAgain}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-[#faf6f8] transition-colors hover:border-white/28"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#d9a679]" />
                      <span>
                        {isThai ? "สับไพ่เปิดใบใหม่" : "Shuffle & Draw Again"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShareFortune()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#d9a679] px-4 py-2 text-xs font-bold text-[#09080c] transition-opacity hover:opacity-90"
                    >
                      {sharedFortune ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>{isThai ? "คัดลอกคำทำนายแล้ว" : "Copied!"}</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" />
                          <span>
                            {isThai ? "แชร์ผลดูดวง" : "Share Reading"}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-white/12 px-4 py-5 text-center text-xs text-[#9b8f96]">
                  {isThai
                    ? "👆 แตะเลือกไพ่ทาโรต์ 1 ใบด้านบนเพื่อเปิดคำทำนายประจำวันของคุณ"
                    : "👆 Tap any of the 3 gold-foil Tarot cards above to reveal your reading"}
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT (5 cols): Pinned Song "Dolly" Mini-Game & 4-Step Fan Event */}
        <div
          id="dolly-fan-event"
          className="editorial-card flex flex-col justify-between rounded-[28px] p-6 sm:p-7 lg:col-span-5"
        >
          <div>
            {/* Pinned Song "Dolly" Heart-Tap Mini-Game */}
            <div className="rounded-2xl border border-[#e85d8a]/25 bg-gradient-to-br from-[#e85d8a]/12 via-[#15111b] to-[#110f15] p-4">
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/15">
                  <Image
                    src={PROFILE_CONFIG.heroAssets.primaryPortrait}
                    alt="Pinned Song Dolly"
                    fill
                    sizes="56px"
                    className="object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold tracking-[0.2em] text-[#d9a679] uppercase">
                    📌 {isThai ? "เพลงปักหมุดของดอลลี่" : "PINNED TRACK"}
                  </p>
                  <h3 className="truncate font-[family-name:var(--font-display)] text-base font-bold text-[#faf6f8]">
                    Dolly — Official Theme
                  </h3>
                  <p className="tabular-nums text-[11px] text-[#f3c4d5]">
                    ❤️ {totalSongHearts.toLocaleString()}{" "}
                    {isThai ? "หัวใจจากแฟนคลับ" : "fan hearts"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                  <AnimatePresence>
                    {songBurst.map((id) => (
                      <motion.span
                        key={id}
                        initial={{ opacity: 1, y: 0, scale: 0.8 }}
                        animate={{ opacity: 0, y: -42, scale: 1.35 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.8 }}
                        className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 text-base select-none"
                      >
                        ❤️
                      </motion.span>
                    ))}
                  </AnimatePresence>
                  <button
                    id="pinned-song-heart-btn"
                    type="button"
                    onClick={handleHeartPinnedSong}
                    className="btn-dolly-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                  >
                    <Heart className="h-3.5 w-3.5 fill-white" />
                    <span>{isThai ? "กดใจให้เพลง Dolly" : "Heart Dolly's Song"}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    markMissionDone("song");
                    window.dispatchEvent(new Event(DOLLY_MUSIC_TOGGLE_EVENT));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-[#faf6f8] hover:border-white/28"
                >
                  <Music2 className="h-3.5 w-3.5 text-[#d9a679]" />
                  <span>{isThai ? "เปิดฟังเลย" : "Listen"}</span>
                </button>

                <a
                  href={DOLLY_FLOW_MUSIC_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markMissionDone("song")}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#d9a679] hover:text-white"
                >
                  <span>Flow Music</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* 4-Step Fan Event Progress */}
            <div className="mt-6">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-sm font-bold text-[#faf6f8]">
                  <Trophy className="h-4 w-4 text-[#d9a679]" />
                  <span>
                    {isThai
                      ? "ภารกิจอีเวนต์ Lucky Star"
                      : "Lucky Star Fan Event"}
                  </span>
                </h4>
                <span className="tabular-nums text-xs font-bold text-[#d9a679]">
                  {completedCount} / {missionKeys.length}
                </span>
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#e85d8a] to-[#d9a679] transition-all duration-500"
                  style={{
                    width: `${(completedCount / missionKeys.length) * 100}%`,
                  }}
                />
              </div>

              <div className="mt-4 space-y-2.5">
                {/* Mission 1: Pinned Song */}
                <button
                  type="button"
                  onClick={handleHeartPinnedSong}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left text-xs transition-colors ${
                    completedMissions.song
                      ? "border-emerald-400/30 bg-emerald-500/[0.08] text-emerald-100"
                      : "border-white/10 bg-white/[0.025] text-[#e7dde2] hover:border-white/22"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        completedMissions.song
                          ? "text-emerald-400"
                          : "text-white/25"
                      }`}
                    />
                    <span>
                      {isThai
                        ? "1. กดฟัง & กดใจให้เพลงปักหมุด Dolly"
                        : "1. Heart & listen to pinned song Dolly"}
                    </span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#d9a679]">
                    {completedMissions.song ? "✓" : "+1"}
                  </span>
                </button>

                {/* Mission 2: Tarot */}
                <div
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-xs ${
                    completedMissions.tarot
                      ? "border-emerald-400/30 bg-emerald-500/[0.08] text-emerald-100"
                      : "border-white/10 bg-white/[0.025] text-[#c7bcc2]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        completedMissions.tarot
                          ? "text-emerald-400"
                          : "text-white/25"
                      }`}
                    />
                    <span>
                      {isThai
                        ? "2. เปิดไพ่ทาโรต์เช็กดวงวันนี้ (ด้านซ้าย)"
                        : "2. Flip 1 daily Tarot card"}
                    </span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#d9a679]">
                    {completedMissions.tarot ? "✓" : "🔮"}
                  </span>
                </div>

                {/* Mission 3: TikTok Like & DM */}
                <a
                  href={DOLLY_DIRECT_TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markMissionDone("tiktok")}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-xs transition-colors ${
                    completedMissions.tiktok
                      ? "border-emerald-400/30 bg-emerald-500/[0.08] text-emerald-100"
                      : "border-white/10 bg-white/[0.025] text-[#e7dde2] hover:border-white/22"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        completedMissions.tiktok
                          ? "text-emerald-400"
                          : "text-white/25"
                      }`}
                    />
                    <span>
                      {isThai
                        ? "3. กดไลก์คลิปปักหมุด @naomimouymumu"
                        : "3. Like pinned clips on @naomimouymumu"}
                    </span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#d9a679]" />
                </a>

                {/* Mission 4: Follow TOP-1919 */}
                <a
                  href={TOP1919_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markMissionDone("top1919")}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-xs transition-colors ${
                    completedMissions.top1919
                      ? "border-emerald-400/30 bg-emerald-500/[0.08] text-emerald-100"
                      : "border-white/10 bg-white/[0.025] text-[#e7dde2] hover:border-white/22"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        completedMissions.top1919
                          ? "text-emerald-400"
                          : "text-white/25"
                      }`}
                    />
                    <span>
                      {isThai
                        ? "4. ติดตามช่องห้องเต้น TOP-1919 (@top1919s)"
                        : "4. Follow TOP-1919 (@top1919s)"}
                    </span>
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#d9a679]" />
                </a>
              </div>
            </div>
          </div>

          {/* Unlockable Lucky Star VIP Pass */}
          <div className="mt-6">
            {allCompleted ? (
              <div
                id="lucky-star-vip-pass"
                className="rounded-2xl border border-[#d9a679]/55 bg-gradient-to-br from-[#d9a679]/22 via-[#19131d] to-[#e85d8a]/18 p-4 text-center"
              >
                <p className="text-[10px] font-bold tracking-[0.22em] text-[#f3d4b4] uppercase">
                  🏆 UNLOCKED • DOLLY LUCKY STAR PASS
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-white">
                  CODE: DOLLY-ROSE-1919
                </p>
                <p className="mt-1 text-[11px] text-[#e7dde2]">
                  {isThai
                    ? "แคปหน้าจอนี้ส่งทักดอลลี่ใน TikTok @naomimouymumu ได้เลย ดอลลี่ตอบเอง!"
                    : "Screenshot this VIP Pass & DM Dolly on TikTok @naomimouymumu — she replies personally!"}
                </p>
                <a
                  href={DOLLY_DIRECT_TIKTOK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#faf6f8] px-4 py-2 text-xs font-bold text-[#09080c]"
                >
                  <span>{isThai ? "ส่งทักดอลลี่ใน TikTok" : "DM Dolly Now"}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <p className="rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3 text-center text-[11px] text-[#9b8f96]">
                {isThai
                  ? "✨ ทำครบทั้ง 4 ภารกิจเพื่อปลดล็อกการ์ด Lucky Star VIP ส่งทักดอลลี่ใน TikTok"
                  : "✨ Complete all 4 quick missions to unlock your Lucky Star VIP Pass"}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
