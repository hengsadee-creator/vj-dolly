import type { Dictionary, LanguageOption, SupportedLang } from "./types";
import {
  COIN_SUPPORT_COPY,
  PWA_DICTIONARIES,
  PWA_NAV_EXTRA,
} from "./pwaDictionaries";
import {
  EXTRA_LANGUAGE_OPTIONS,
  buildExtraDictionaries,
} from "./extraLanguages";
import { PAGES_EXTRA_COPY } from "./pagesCopy";

export type CoreLang = "en" | "th" | "zh" | "ja" | "ko" | "vi" | "id";

const CORE_LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "en",
    nativeName: "English",
    englishName: "English",
    flag: "🇬🇧",
    locale: "en-US",
    greeting: "Welcome, Dolly's Fan!",
  },
  {
    code: "th",
    nativeName: "ภาษาไทย",
    englishName: "Thai",
    flag: "🇹🇭",
    locale: "th-TH",
    greeting: "ยินดีต้อนรับสู่โลกของดอลลี่ 💕",
  },
  {
    code: "zh",
    nativeName: "简体中文",
    englishName: "Simplified Chinese",
    flag: "🇨🇳",
    locale: "zh-CN",
    greeting: "欢迎来到 Dolly 的官方粉丝空间 💕",
  },
  {
    code: "ja",
    nativeName: "日本語",
    englishName: "Japanese",
    flag: "🇯🇵",
    locale: "ja-JP",
    greeting: "Dollyの公式ファンポータルへようこそ 💕",
  },
  {
    code: "ko",
    nativeName: "한국어",
    englishName: "Korean",
    flag: "🇰🇷",
    locale: "ko-KR",
    greeting: "Dolly 공식 팬 포털에 오신 것을 환영해요 💕",
  },
  {
    code: "vi",
    nativeName: "Tiếng Việt",
    englishName: "Vietnamese",
    flag: "🇻🇳",
    locale: "vi-VN",
    greeting: "Chào mừng bạn đến với thế giới của Dolly 💕",
  },
  {
    code: "id",
    nativeName: "Bahasa Indonesia",
    englishName: "Indonesian",
    flag: "🇮🇩",
    locale: "id-ID",
    greeting: "Selamat datang di portal resmi Dolly 💕",
  },
];

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  ...CORE_LANGUAGE_OPTIONS,
  ...EXTRA_LANGUAGE_OPTIONS,
];

export const SUPPORTED_LANG_CODES: SupportedLang[] = LANGUAGE_OPTIONS.map(
  (o) => o.code
);

export const DEFAULT_LANG: SupportedLang = "en";

export function detectBrowserLanguage(): SupportedLang {
  if (typeof navigator === "undefined") return DEFAULT_LANG;
  const candidates = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];

  for (const raw of candidates) {
    const lower = raw.toLowerCase();
    if (
      lower === "zh-tw" ||
      lower === "zh-hk" ||
      lower === "zh-hant" ||
      lower.startsWith("zh-hant")
    ) {
      return "zh-TW";
    }
    const code = lower.split("-")[0];
    if (code === "fil" || code === "tl") return "tl";
    if (
      code === "th" ||
      code === "en" ||
      code === "zh" ||
      code === "ja" ||
      code === "ko" ||
      code === "vi" ||
      code === "id" ||
      code === "ms" ||
      code === "es" ||
      code === "lo"
    ) {
      return code;
    }
  }
  return DEFAULT_LANG;
}

type BaseDictionary = Omit<Dictionary, "pwa" | "nav"> & {
  nav: Omit<
    Dictionary["nav"],
    "home" | "about" | "alerts" | "installApp" | "settings"
  >;
};

const RAW_DICTIONARIES: Record<CoreLang, BaseDictionary> = {
  en: {
    meta: {
      title: "VJ Dolly — Official Moments & Global Fan Portal",
      description:
        "Official Moments & Global Fan Portal for VJ Dolly (@naomimouymumu), Dance VJ Thailand under @TOP-1919 / top 191.",
    },
    gate: {
      eyebrow: "OFFICIAL FAN PORTAL • THAILAND",
      heading: "Choose Your Language",
      subheading:
        "Welcome to VJ Dolly's Official Moments. Pick your preferred language for the best experience.",
      recommended: "Recommended",
      enterButton: "Enter Dolly's World",
      rememberNote: "Saved automatically — switch anytime from the top bar.",
    },
    nav: {
      moments: "Moments",
      schedule: "Schedule",
      links: "Links",
      language: "Language",
    },
    hero: {
      officialPortal: "OFFICIAL MOMENTS",
      role: "Dance VJ Thailand 🇹🇭",
      bio: "Hi! I'm Dolly 🇹🇭 Dance VJ Thailand. Love dancing & having fun! Come support & vibe with me 💕",
      liveNowBadge: "LIVE NOW • DOLLY",
      liveNowRoomBadge: "LIVE NOW • ROOM TOP-1919",
      joinLiveCta: "Join Dolly's LIVE Room",
      joinRoomLiveCta: "Watch @TOP-1919 LIVE",
      visitTikTokCta: "Follow @naomimouymumu",
      exploreMoments: "Official Moments",
      offlineStatusPrefix: "Resting",
      nextLivePrefix: "Next Live",
      nextLiveCountdownLabel: "Starts in",
      dailyLiveWindowShort: "04:00 - 08:00 AM (TH)",
      hoursShort: "h",
      minutesShort: "m",
      secondsShort: "s",
      activeWindowNote: "Regular Live Hours Active",
    },
    clock: {
      thailandTimeLabel: "Thailand Live Clock",
      bangkokZone: "Bangkok • ICT (UTC+7)",
      regularScheduleTitle: "Regular Live Schedule",
      dailyLabel: "Daily Stream",
      thailandScheduleLabel: "Thailand Time",
      yourLocalTimeLabel: "Your Local Time",
      sameTimezoneNote: "You're in the same timezone as Dolly!",
      nextDayHint: "+1 day",
      prevDayHint: "-1 day",
      countdownTitle: "Next 04:00 AM ICT Session",
      liveRightNowNote: "Live window is open right now — tap to join!",
    },
    links: {
      sectionEyebrow: "OFFICIAL CHANNELS",
      sectionTitle: "Connect & Vibe With Dolly",
      sectionSubtitle:
        "Verified personal channels and the official TOP-1919 / top 191 Dance VJ room.",
      personalHubTag: "PERSONAL SPOTLIGHT",
      personalHubTitle: "VJ Dolly Hub",
      personalHubDesc:
        "Jump straight into Dolly's TikTok LIVE room, daily dance clips, and Lemon8 diaries.",
      agencyHubTag: "AGENCY & ROOM HUB",
      agencyHubTitle: "TOP-1919 / top 191",
      agencyHubDesc:
        "Official Dance VJ room channel where Dolly performs live with the TOP-1919 crew.",
      openAction: "Open",
      badges: {
        liveSpotlight: "LIVE Room",
        official: "Official",
        dailyUpdates: "Lifestyle",
        agencyRoom: "Official Room",
      },
      items: {
        tiktokLive: {
          title: "TikTok LIVE Room",
          subtitle: "Watch Dolly dance & hang out live",
        },
        tiktokProfile: {
          title: "TikTok Official Profile",
          subtitle: "Dance clips, behind-the-scenes & updates",
        },
        lemon8: {
          title: "Lemon8 Diary",
          subtitle: "Outfits, beauty picks & cute snapshots",
        },
        fanSupport: {
          title: "Support & Fan Club",
          subtitle: "Send love & cheer during live sessions 💕",
        },
        roomChannel: {
          title: "Room TOP-1919 / top 191",
          subtitle: "Official agency channel & stage highlights",
        },
        roomLive: {
          title: "TOP-1919 Live Stage",
          subtitle: "Tune in to the main room broadcast",
        },
      },
    },
    gallery: {
      eyebrow: "EDITORIAL ARCHIVE",
      title: "Official Moments",
      subtitle:
        "Stage sparkles, backstage winks, and candid memories — synced directly from Dolly's collection.",
      liveSyncDrive: "Synced with Google Drive",
      curatedArchive: "Dolly Official Collection",
      allFilter: "All Moments",
      favoritesFilter: "Loved",
      photosCount: "moments",
      tapToView: "View",
      lovedTooltip: "Remove love",
      loveTooltip: "Send love",
      emptyFavorites: "Tap the heart on any photo to save your favorite Dolly moments here 💕",
      lightboxSwipeHint: "Swipe or use arrow keys to browse",
      closeLabel: "Close",
      captions: {
        moment1: "Cheek-heart wink before showtime 💕",
        moment2: "Crimson stage energy at TOP-1919 ✨",
        moment3: "Ribbon noir stage look — ready to dance",
        moment4: "Pink spotlight glow between sets",
        moment5: "Backstage peace & smiles for every fan ✌️",
        moment6: "Sparkle break after rehearsal",
      },
    },
    footer: {
      craftedFor: "Official Global Fan Portal for VJ Dolly (@naomimouymumu)",
      dailyLiveReminder: "Daily Live 04:00 - 08:00 AM ICT • @TOP-1919 / top 191",
      backToTop: "Back to top",
    },
  },

  th: {
    meta: {
      title: "VJ Dolly — โมเมนต์ทางการ & แฟนพอร์ทัลทั่วโลก",
      description:
        "เว็บไซต์ทางการของ VJ Dolly (@naomimouymumu) แดนซ์วีเจประเทศไทย สังกัดห้อง @TOP-1919 / top 191",
    },
    gate: {
      eyebrow: "OFFICIAL FAN PORTAL • ประเทศไทย",
      heading: "เลือกภาษาของคุณ",
      subheading:
        "ยินดีต้อนรับสู่ Official Moments ของ VJ Dolly เลือกภาษาที่ต้องการเพื่อเข้าชมได้เลยค่ะ 💕",
      recommended: "แนะนำสำหรับคุณ",
      enterButton: "เข้าสู่โลกของดอลลี่",
      rememberNote: "ระบบจะจดจำภาษาไว้ให้ และสามารถเปลี่ยนได้ตลอดเวลาที่แถบด้านบน",
    },
    nav: {
      moments: "โมเมนต์",
      schedule: "ตารางไลฟ์",
      links: "ช่องทาง",
      language: "ภาษา",
    },
    hero: {
      officialPortal: "OFFICIAL MOMENTS",
      role: "Dance VJ Thailand 🇹🇭",
      bio: "สวัสดีค่า ดอลลี่เองนะคะ 🇹🇭 Dance VJ Thailand ชอบเต้นและชอบความสนุก มาเชียร์และจอยไปด้วยกันน้า 💕",
      liveNowBadge: "กำลังไลฟ์อยู่ • DOLLY",
      liveNowRoomBadge: "กำลังไลฟ์อยู่ • ห้อง TOP-1919",
      joinLiveCta: "เข้าห้องไลฟ์ดอลลี่เลย",
      joinRoomLiveCta: "ชมไลฟ์ห้อง @TOP-1919",
      visitTikTokCta: "ติดตาม @naomimouymumu",
      exploreMoments: "ชมภาพโมเมนต์",
      offlineStatusPrefix: "กำลังพักผ่อน",
      nextLivePrefix: "เจอกันไลฟ์",
      nextLiveCountdownLabel: "เริ่มในอีก",
      dailyLiveWindowShort: "04:00 - 08:00 น. (เวลาไทย)",
      hoursShort: "ชม.",
      minutesShort: "น.",
      secondsShort: "วิ.",
      activeWindowNote: "อยู่ในช่วงเวลาไลฟ์ประจำ",
    },
    clock: {
      thailandTimeLabel: "เวลาประเทศไทยแบบเรียลไทม์",
      bangkokZone: "กรุงเทพฯ • ICT (UTC+7)",
      regularScheduleTitle: "ตารางไลฟ์ประจำทุกวัน",
      dailyLabel: "ไลฟ์ทุกวัน",
      thailandScheduleLabel: "เวลาประเทศไทย",
      yourLocalTimeLabel: "เวลาท้องถิ่นของคุณ",
      sameTimezoneNote: "คุณอยู่โซนเวลาเดียวกับดอลลี่เลย!",
      nextDayHint: "วันถัดไป",
      prevDayHint: "วันก่อนหน้า",
      countdownTitle: "นับถอยหลังสู่ไลฟ์ 04:00 น. (เวลาไทย)",
      liveRightNowNote: "ตอนนี้ถึงช่วงเวลาไลฟ์แล้ว กดเข้าห้องได้เลย!",
    },
    links: {
      sectionEyebrow: "ช่องทางอย่างเป็นทางการ",
      sectionTitle: "ติดตามและมาจอยกับดอลลี่",
      sectionSubtitle:
        "รวมลิงก์ช่องทางส่วนตัวของ VJ Dolly และช่องสังกัดห้อง @TOP-1919 / top 191",
      personalHubTag: "ช่องทางส่วนตัว",
      personalHubTitle: "VJ Dolly Hub",
      personalHubDesc:
        "เข้าห้อง TikTok LIVE ของดอลลี่ ชมคลิปเต้นน่ารักๆ และอัปเดตไลฟ์สไตล์บน Lemon8",
      agencyHubTag: "ช่องทางสังกัดและห้องไลฟ์",
      agencyHubTitle: "TOP-1919 / top 191",
      agencyHubDesc:
        "ช่องอย่างเป็นทางการของห้อง Dance VJ ที่ดอลลี่ขึ้นโชว์และไลฟ์ร่วมกับทีม TOP-1919",
      openAction: "เปิดลิงก์",
      badges: {
        liveSpotlight: "ห้องไลฟ์สด",
        official: "ทางการ",
        dailyUpdates: "ไลฟ์สไตล์",
        agencyRoom: "ห้องสังกัด",
      },
      items: {
        tiktokLive: {
          title: "ห้อง TikTok LIVE",
          subtitle: "เข้ามาชมดอลลี่เต้นและคุยเล่นสดๆ",
        },
        tiktokProfile: {
          title: "โปรไฟล์ TikTok หลัก",
          subtitle: "คลิปเต้น โมเมนต์น่ารัก และอัปเดตล่าสุด",
        },
        lemon8: {
          title: "Lemon8 ไดอารี่",
          subtitle: "ลุคการแต่งตัว บิวตี้ และภาพน่ารักประจำวัน",
        },
        fanSupport: {
          title: "ซัพพอร์ต & แฟนคลับ",
          subtitle: "ส่งกำลังใจและของขวัญให้ดอลลี่ในไลฟ์ 💕",
        },
        roomChannel: {
          title: "ช่องห้อง TOP-1919 / top 191",
          subtitle: "ช่องทางการของสังกัดและไฮไลต์บนเวที",
        },
        roomLive: {
          title: "ห้องไลฟ์หลัก TOP-1919",
          subtitle: "รับชมไลฟ์เวทีใหญ่ของห้อง top 191",
        },
      },
    },
    gallery: {
      eyebrow: "แกลเลอรีอย่างเป็นทางการ",
      title: "Official Moments",
      subtitle:
        "รวมภาพสเตจสุดปัง เบื้องหลังสุดคิวท์ และความทรงจำดีๆ ซิงก์ตรงจากคอลเลกชันของดอลลี่",
      liveSyncDrive: "ซิงก์ตรงจาก Google Drive",
      curatedArchive: "คอลเลกชันภาพทางการของดอลลี่",
      allFilter: "ภาพทั้งหมด",
      favoritesFilter: "ที่ถูกใจ",
      photosCount: "ภาพ",
      tapToView: "ดูภาพเต็ม",
      lovedTooltip: "ยกเลิกถูกใจ",
      loveTooltip: "กดหัวใจ",
      emptyFavorites: "กดหัวใจที่ภาพที่ชอบเพื่อเก็บโมเมนต์ของดอลลี่ไว้ที่นี่ได้เลย 💕",
      lightboxSwipeHint: "ปัดซ้าย-ขวา หรือใช้ปุ่มลูกศรเพื่อเลื่อนดูภาพ",
      closeLabel: "ปิด",
      captions: {
        moment1: "ส่งหัวใจแก้มและวิ้งค์ก่อนขึ้นไลฟ์ 💕",
        moment2: "ลุคแดง-ดำบนสเตจ TOP-1919 ✨",
        moment3: "ชุดเดรสโบว์ดำสุดหรู พร้อมขึ้นโชว์",
        moment4: "เซลฟี่ใต้แสงไฟสีชมพูระหว่างพักเบรก",
        moment5: "ชูสองนิ้วส่งกำลังใจให้แฟนๆ ทุกคนหลังเวที ✌️",
        moment6: "พักซ้อมแป๊บ ขอถ่ายรูปวิ้งค์ๆ หน่อย",
      },
    },
    footer: {
      craftedFor: "แฟนพอร์ทัลอย่างเป็นทางการสำหรับ VJ Dolly (@naomimouymumu)",
      dailyLiveReminder: "ไลฟ์ประจำทุกวัน 04:00 - 08:00 น. (เวลาไทย) • @TOP-1919 / top 191",
      backToTop: "กลับขึ้นด้านบน",
    },
  },

  zh: {
    meta: {
      title: "VJ Dolly — 官方精彩瞬间与全球粉丝站",
      description:
        "泰国舞蹈主播 VJ Dolly (@naomimouymumu) 官方粉丝门户，隶属 @TOP-1919 / top 191。",
    },
    gate: {
      eyebrow: "官方全球粉丝门户 • 泰国",
      heading: "选择您的语言",
      subheading: "欢迎来到 VJ Dolly 的官方瞬间。选择您熟悉的语言即可进入 💕",
      recommended: "为您推荐",
      enterButton: "进入 Dolly 的世界",
      rememberNote: "系统将自动记住您的选择，随时可在顶部切换。",
    },
    nav: {
      moments: "精彩瞬间",
      schedule: "直播时间",
      links: "官方链接",
      language: "语言",
    },
    hero: {
      officialPortal: "OFFICIAL MOMENTS",
      role: "泰国舞蹈主播 🇹🇭",
      bio: "嗨！我是 Dolly 🇹🇭 泰国舞蹈 VJ。热爱跳舞与快乐氛围！快来直播间一起互动应援吧 💕",
      liveNowBadge: "正在直播 • DOLLY",
      liveNowRoomBadge: "正在直播 • TOP-1919 直播间",
      joinLiveCta: "立即进入 Dolly 直播间",
      joinRoomLiveCta: "观看 @TOP-1919 直播",
      visitTikTokCta: "关注 @naomimouymumu",
      exploreMoments: "浏览官方瞬间",
      offlineStatusPrefix: "休息中",
      nextLivePrefix: "下次直播",
      nextLiveCountdownLabel: "距离开播",
      dailyLiveWindowShort: "04:00 - 08:00 AM (泰国时间)",
      hoursShort: "时",
      minutesShort: "分",
      secondsShort: "秒",
      activeWindowNote: "当前处于常规直播时段",
    },
    clock: {
      thailandTimeLabel: "泰国实时时间",
      bangkokZone: "曼谷 • ICT (UTC+7)",
      regularScheduleTitle: "每日固定直播时间",
      dailyLabel: "每日直播",
      thailandScheduleLabel: "泰国时间",
      yourLocalTimeLabel: "您的当地时间",
      sameTimezoneNote: "您与 Dolly 处于同一时区！",
      nextDayHint: "次日",
      prevDayHint: "前一日",
      countdownTitle: "距离下一场 04:00 AM (泰国时间)",
      liveRightNowNote: "直播时段已开启，快来一起嗨！",
    },
    links: {
      sectionEyebrow: "官方频道",
      sectionTitle: "与 Dolly 保持联系",
      sectionSubtitle: "VJ Dolly 官方个人主页及 TOP-1919 / top 191 舞团直播间入口。",
      personalHubTag: "个人官方主页",
      personalHubTitle: "VJ Dolly 专属中心",
      personalHubDesc: "一键直达 Dolly 的 TikTok 直播间、舞蹈视频与 Lemon8 日常分享。",
      agencyHubTag: "公会与房间频道",
      agencyHubTitle: "TOP-1919 / top 191",
      agencyHubDesc: "Dolly 所属的官方舞蹈直播房间频道，精彩舞台不错过。",
      openAction: "前往",
      badges: {
        liveSpotlight: "直播间",
        official: "官方认证",
        dailyUpdates: "日常分享",
        agencyRoom: "官方房间",
      },
      items: {
        tiktokLive: {
          title: "TikTok 直播间",
          subtitle: "实时观看 Dolly 跳舞与暖心互动",
        },
        tiktokProfile: {
          title: "TikTok 官方主页",
          subtitle: "最新舞蹈视频、花絮与动态",
        },
        lemon8: {
          title: "Lemon8 生活志",
          subtitle: "穿搭灵感、美妆与可爱自拍",
        },
        fanSupport: {
          title: "粉丝应援与支持",
          subtitle: "在直播间为 Dolly 送上喜爱与加油 💕",
        },
        roomChannel: {
          title: "TOP-1919 / top 191 频道",
          subtitle: "官方公会主页与舞台高光时刻",
        },
        roomLive: {
          title: "TOP-1919 房间直播",
          subtitle: "直达 top 191 主舞台直播间",
        },
      },
    },
    gallery: {
      eyebrow: "官方写真画廊",
      title: "Official Moments",
      subtitle: "舞台闪耀时刻、后台可爱眨眼与珍藏记忆，与 Dolly 的云端相册实时同步。",
      liveSyncDrive: "已同步 Google Drive",
      curatedArchive: "Dolly 官方精选相册",
      allFilter: "全部瞬间",
      favoritesFilter: "我的心动",
      photosCount: "张瞬间",
      tapToView: "查看大图",
      lovedTooltip: "取消心动",
      loveTooltip: "点亮爱心",
      emptyFavorites: "点击照片上的爱心，收藏你最喜欢的 Dolly 瞬间吧 💕",
      lightboxSwipeHint: "左右滑动或使用方向键切换照片",
      closeLabel: "关闭",
      captions: {
        moment1: "开播前的脸颊比心与可爱眨眼 💕",
        moment2: "TOP-1919 舞台上的红黑热舞气场 ✨",
        moment3: "蝴蝶结黑裙舞台造型，闪耀登场",
        moment4: "粉色舞台灯光下的近距离心动自拍",
        moment5: "后台比耶，把好心情送给每位粉丝 ✌️",
        moment6: "排练间隙的闪亮小日常",
      },
    },
    footer: {
      craftedFor: "VJ Dolly (@naomimouymumu) 官方全球粉丝站",
      dailyLiveReminder: "每日直播 04:00 - 08:00 AM (泰国时间) • @TOP-1919 / top 191",
      backToTop: "返回顶部",
    },
  },

  ja: {
    meta: {
      title: "VJ Dolly — 公式モーメンツ＆グローバルファンポータル",
      description:
        "タイのダンスVJ Dolly (@naomimouymumu) の公式ファンサイト（@TOP-1919 / top 191 所属）。",
    },
    gate: {
      eyebrow: "OFFICIAL FAN PORTAL • タイ",
      heading: "言語を選択してください",
      subheading:
        "VJ Dollyの公式モーメンツへようこそ。お好みの言語を選んでお楽しみください 💕",
      recommended: "おすすめ",
      enterButton: "Dollyの世界へ入る",
      rememberNote: "設定は保存され、上部バーからいつでも変更できます。",
    },
    nav: {
      moments: "モーメンツ",
      schedule: "配信予定",
      links: "リンク",
      language: "言語",
    },
    hero: {
      officialPortal: "OFFICIAL MOMENTS",
      role: "タイのダンスVJ 🇹🇭",
      bio: "こんにちは！タイのダンスVJ、Dollyです 🇹🇭 ダンスと楽しい時間が大好き！ぜひ配信で一緒に盛り上がろうね 💕",
      liveNowBadge: "ライブ配信中 • DOLLY",
      liveNowRoomBadge: "配信中 • TOP-1919 ルーム",
      joinLiveCta: "DollyのLIVEルームへ",
      joinRoomLiveCta: "@TOP-1919 のLIVEを見る",
      visitTikTokCta: "@naomimouymumu をフォロー",
      exploreMoments: "公式フォトを見る",
      offlineStatusPrefix: "お休み中",
      nextLivePrefix: "次回配信",
      nextLiveCountdownLabel: "開始まで",
      dailyLiveWindowShort: "04:00 - 08:00 AM (タイ時間)",
      hoursShort: "時間",
      minutesShort: "分",
      secondsShort: "秒",
      activeWindowNote: "レギュラー配信時間中",
    },
    clock: {
      thailandTimeLabel: "タイ現地時刻（リアルタイム）",
      bangkokZone: "バンコク • ICT (UTC+7)",
      regularScheduleTitle: "毎日レギュラー配信",
      dailyLabel: "毎日配信",
      thailandScheduleLabel: "タイ時間",
      yourLocalTimeLabel: "あなたの現地時間",
      sameTimezoneNote: "Dollyと同じタイムゾーンです！",
      nextDayHint: "翌日",
      prevDayHint: "前日",
      countdownTitle: "次回 04:00 AM (タイ時間) まで",
      liveRightNowNote: "ただいま配信タイム！ぜひ遊びに来てね！",
    },
    links: {
      sectionEyebrow: "公式チャンネル",
      sectionTitle: "Dollyとつながろう",
      sectionSubtitle:
        "VJ Dollyの公式個人アカウントと、所属ルーム @TOP-1919 / top 191 の公式リンク集。",
      personalHubTag: "パーソナルハブ",
      personalHubTitle: "VJ Dolly 公式ハブ",
      personalHubDesc:
        "TikTok LIVEルームや最新のダンス動画、Lemon8の日常投稿へダイレクトにアクセス。",
      agencyHubTag: "所属ルーム・エージェンシー",
      agencyHubTitle: "TOP-1919 / top 191",
      agencyHubDesc:
        "Dollyがステージ出演するダンスVJ公式ルームチャンネル。",
      openAction: "開く",
      badges: {
        liveSpotlight: "LIVE配信",
        official: "公式",
        dailyUpdates: "ライフスタイル",
        agencyRoom: "公式ルーム",
      },
      items: {
        tiktokLive: {
          title: "TikTok LIVEルーム",
          subtitle: "Dollyのダンス配信をリアルタイムで応援",
        },
        tiktokProfile: {
          title: "TikTok 公式プロフィール",
          subtitle: "ダンスクリップ・オフショット・最新情報",
        },
        lemon8: {
          title: "Lemon8 ダイアリー",
          subtitle: "コーデ・コスメ・かわいいオフショット",
        },
        fanSupport: {
          title: "ファンサポート＆応援",
          subtitle: "ライブ配信でたくさんのエールを送ろう 💕",
        },
        roomChannel: {
          title: "TOP-1919 / top 191 チャンネル",
          subtitle: "所属ルームの公式アカウント＆ステージ映像",
        },
        roomLive: {
          title: "TOP-1919 ライブステージ",
          subtitle: "メインルームの配信をチェック",
        },
      },
    },
    gallery: {
      eyebrow: "公式フォトアーカイブ",
      title: "Official Moments",
      subtitle:
        "ステージの輝きやバックステージの可愛いウィンクまで、Dollyのコレクションと自動連携。",
      liveSyncDrive: "Google Drive 連携中",
      curatedArchive: "Dolly 公式コレクション",
      allFilter: "すべて",
      favoritesFilter: "お気に入り",
      photosCount: "枚",
      tapToView: "拡大表示",
      lovedTooltip: "お気に入り解除",
      loveTooltip: "いいねを送る",
      emptyFavorites: "写真のハートをタップして、お気に入りのDollyを保存しよう 💕",
      lightboxSwipeHint: "スワイプまたは矢印キーで切り替え",
      closeLabel: "閉じる",
      captions: {
        moment1: "本番前のほっぺハート＆ウィンク 💕",
        moment2: "TOP-1919 ステージの情熱レッドスタイル ✨",
        moment3: "ブラックリボンの華やかステージ衣装",
        moment4: "ピンクライトに包まれたキュートな自撮り",
        moment5: "バックステージからファンへピース ✌️",
        moment6: "リハーサル合間のキラキラショット",
      },
    },
    footer: {
      craftedFor: "VJ Dolly (@naomimouymumu) 公式グローバルファンポータル",
      dailyLiveReminder: "毎日配信 04:00 - 08:00 AM ICT • @TOP-1919 / top 191",
      backToTop: "トップへ戻る",
    },
  },

  ko: {
    meta: {
      title: "VJ Dolly — 공식 모멘츠 & 글로벌 팬 포털",
      description:
        "태국 댄스 VJ Dolly (@naomimouymumu) 공식 팬 포털 (@TOP-1919 / top 191 소속).",
    },
    gate: {
      eyebrow: "OFFICIAL FAN PORTAL • 태국",
      heading: "언어를 선택해 주세요",
      subheading:
        "VJ Dolly의 공식 모멘츠에 오신 것을 환영해요. 편한 언어를 선택해 입장해 주세요 💕",
      recommended: "추천 언어",
      enterButton: "Dolly의 세계로 입장",
      rememberNote: "선택한 언어는 저장되며 상단 메뉴에서 언제든 변경할 수 있어요.",
    },
    nav: {
      moments: "모멘츠",
      schedule: "방송 일정",
      links: "링크",
      language: "언어",
    },
    hero: {
      officialPortal: "OFFICIAL MOMENTS",
      role: "태국 댄스 VJ 🇹🇭",
      bio: "안녕! 태국 댄스 VJ Dolly예요 🇹🇭 춤추고 즐겁게 노는 걸 좋아해요! 라이브에서 함께 응원하고 즐겨요 💕",
      liveNowBadge: "지금 라이브 중 • DOLLY",
      liveNowRoomBadge: "라이브 중 • TOP-1919 룸",
      joinLiveCta: "Dolly 라이브 입장하기",
      joinRoomLiveCta: "@TOP-1919 라이브 보기",
      visitTikTokCta: "@naomimouymumu 팔로우",
      exploreMoments: "공식 포토 보기",
      offlineStatusPrefix: "휴식 중",
      nextLivePrefix: "다음 라이브",
      nextLiveCountdownLabel: "시작까지",
      dailyLiveWindowShort: "04:00 - 08:00 AM (태국 시간)",
      hoursShort: "시간",
      minutesShort: "분",
      secondsShort: "초",
      activeWindowNote: "정규 라이브 시간 진행 중",
    },
    clock: {
      thailandTimeLabel: "태국 실시간 시계",
      bangkokZone: "방콕 • ICT (UTC+7)",
      regularScheduleTitle: "매일 정규 라이브 일정",
      dailyLabel: "매일 방송",
      thailandScheduleLabel: "태국 시간",
      yourLocalTimeLabel: "내 현지 시간",
      sameTimezoneNote: "Dolly와 같은 시간대에 계시네요!",
      nextDayHint: "다음 날",
      prevDayHint: "전날",
      countdownTitle: "다음 04:00 AM (태국 시간) 방송까지",
      liveRightNowNote: "지금 정규 라이브 시간이에요! 바로 참여해 보세요!",
    },
    links: {
      sectionEyebrow: "공식 채널",
      sectionTitle: "Dolly와 함께해요",
      sectionSubtitle:
        "VJ Dolly 공식 개인 채널과 소속 룸 @TOP-1919 / top 191 링크를 한눈에 확인하세요.",
      personalHubTag: "개인 공식 허브",
      personalHubTitle: "VJ Dolly 허브",
      personalHubDesc:
        "Dolly의 틱톡 라이브 룸, 댄스 영상, Lemon8 일상 기록으로 바로 이동하세요.",
      agencyHubTag: "소속 룸 & 에이전시",
      agencyHubTitle: "TOP-1919 / top 191",
      agencyHubDesc:
        "Dolly가 함께 무대를 꾸미는 공식 댄스 VJ 룸 채널입니다.",
      openAction: "열기",
      badges: {
        liveSpotlight: "LIVE 룸",
        official: "공식",
        dailyUpdates: "일상",
        agencyRoom: "공식 룸",
      },
      items: {
        tiktokLive: {
          title: "TikTok LIVE 룸",
          subtitle: "Dolly의 생생한 댄스 라이브 함께 보기",
        },
        tiktokProfile: {
          title: "TikTok 공식 프로필",
          subtitle: "댄스 클립, 비하인드 & 최신 소식",
        },
        lemon8: {
          title: "Lemon8 다이어리",
          subtitle: "데일리 룩, 뷰티 & 귀여운 스냅",
        },
        fanSupport: {
          title: "팬 서포트 & 응원",
          subtitle: "라이브에서 Dolly에게 따뜻한 응원 보내기 💕",
        },
        roomChannel: {
          title: "TOP-1919 / top 191 채널",
          subtitle: "공식 소속 룸 계정 및 무대 하이라이트",
        },
        roomLive: {
          title: "TOP-1919 라이브 스테이지",
          subtitle: "메인 룸 라이브 방송 바로 가기",
        },
      },
    },
    gallery: {
      eyebrow: "공식 포토 아카이브",
      title: "Official Moments",
      subtitle:
        "무대 위 반짝이는 순간과 백스테이지 윙크까지 — Dolly 컬렉션과 실시간 연동됩니다.",
      liveSyncDrive: "Google Drive 연동됨",
      curatedArchive: "Dolly 공식 컬렉션",
      allFilter: "전체 보기",
      favoritesFilter: "좋아요",
      photosCount: "장의 순간",
      tapToView: "크게 보기",
      lovedTooltip: "좋아요 취소",
      loveTooltip: "하트 누르기",
      emptyFavorites: "사진의 하트를 눌러 좋아하는 Dolly의 순간을 모아 보세요 💕",
      lightboxSwipeHint: "스와이프하거나 방향키로 넘겨 보세요",
      closeLabel: "닫기",
      captions: {
        moment1: "무대 전 사랑스러운 볼하트 윙크 💕",
        moment2: "TOP-1919 무대 위 강렬한 레드 에너지 ✨",
        moment3: "우아한 블랙 리본 스테이지 룩",
        moment4: "핑크 조명 아래 반짝이는 셀카",
        moment5: "팬들에게 보내는 백스테이지 브이 ✌️",
        moment6: "연습 사이 반짝이는 휴식 타임",
      },
    },
    footer: {
      craftedFor: "VJ Dolly (@naomimouymumu) 공식 글로벌 팬 포털",
      dailyLiveReminder: "매일 라이브 04:00 - 08:00 AM ICT • @TOP-1919 / top 191",
      backToTop: "맨 위로",
    },
  },

  vi: {
    meta: {
      title: "VJ Dolly — Khoảnh Khắc Chính Thức & Cổng Fan Toàn Cầu",
      description:
        "Trang fan chính thức của VJ Dolly (@naomimouymumu), Dance VJ Thái Lan thuộc @TOP-1919 / top 191.",
    },
    gate: {
      eyebrow: "CỔNG FAN CHÍNH THỨC • THÁI LAN",
      heading: "Chọn Ngôn Ngữ Của Bạn",
      subheading:
        "Chào mừng đến với Official Moments của VJ Dolly. Hãy chọn ngôn ngữ bạn muốn nhé 💕",
      recommended: "Đề xuất",
      enterButton: "Vào Thế Giới Của Dolly",
      rememberNote: "Lựa chọn sẽ được lưu tự động — bạn có thể đổi bất cứ lúc nào ở thanh trên.",
    },
    nav: {
      moments: "Khoảnh khắc",
      schedule: "Lịch Live",
      links: "Liên kết",
      language: "Ngôn ngữ",
    },
    hero: {
      officialPortal: "OFFICIAL MOMENTS",
      role: "Dance VJ Thái Lan 🇹🇭",
      bio: "Chào bạn! Mình là Dolly 🇹🇭 Dance VJ Thái Lan. Mê nhảy và thích lan tỏa niềm vui! Vào live ủng hộ và quẩy cùng mình nhé 💕",
      liveNowBadge: "ĐANG LIVE • DOLLY",
      liveNowRoomBadge: "ĐANG LIVE • PHÒNG TOP-1919",
      joinLiveCta: "Vào Phòng LIVE Của Dolly",
      joinRoomLiveCta: "Xem LIVE @TOP-1919",
      visitTikTokCta: "Theo dõi @naomimouymumu",
      exploreMoments: "Xem Khoảnh Khắc",
      offlineStatusPrefix: "Đang nghỉ ngơi",
      nextLivePrefix: "Lịch live tiếp theo",
      nextLiveCountdownLabel: "Bắt đầu sau",
      dailyLiveWindowShort: "04:00 - 08:00 AM (Giờ Thái Lan)",
      hoursShort: "g",
      minutesShort: "p",
      secondsShort: "s",
      activeWindowNote: "Đang trong khung giờ live hằng ngày",
    },
    clock: {
      thailandTimeLabel: "Giờ Thái Lan Trực Tiếp",
      bangkokZone: "Bangkok • ICT (UTC+7)",
      regularScheduleTitle: "Lịch Live Hằng Ngày",
      dailyLabel: "Phát sóng mỗi ngày",
      thailandScheduleLabel: "Giờ Thái Lan",
      yourLocalTimeLabel: "Giờ Địa Phương Của Bạn",
      sameTimezoneNote: "Bạn cùng múi giờ với Dolly luôn!",
      nextDayHint: "+1 ngày",
      prevDayHint: "-1 ngày",
      countdownTitle: "Đếm ngược tới phiên live 04:00 AM ICT",
      liveRightNowNote: "Đã tới giờ live rồi — nhấn vào cổ vũ Dolly ngay!",
    },
    links: {
      sectionEyebrow: "KÊNH CHÍNH THỨC",
      sectionTitle: "Kết Nối & Cháy Hết Mình Cùng Dolly",
      sectionSubtitle:
        "Các kênh cá nhân đã xác minh của VJ Dolly và kênh phòng nhảy chính thức TOP-1919 / top 191.",
      personalHubTag: "KÊNH CÁ NHÂN",
      personalHubTitle: "VJ Dolly Hub",
      personalHubDesc:
        "Vào thẳng phòng TikTok LIVE của Dolly, xem clip nhảy và nhật ký Lemon8 mỗi ngày.",
      agencyHubTag: "PHÒNG & CÔNG TY",
      agencyHubTitle: "TOP-1919 / top 191",
      agencyHubDesc:
        "Kênh phòng Dance VJ chính thức nơi Dolly biểu diễn cùng đội ngũ TOP-1919.",
      openAction: "Mở",
      badges: {
        liveSpotlight: "Phòng LIVE",
        official: "Chính thức",
        dailyUpdates: "Đời sống",
        agencyRoom: "Phòng chính thức",
      },
      items: {
        tiktokLive: {
          title: "Phòng TikTok LIVE",
          subtitle: "Xem Dolly nhảy và trò chuyện trực tiếp",
        },
        tiktokProfile: {
          title: "Trang TikTok Chính Thức",
          subtitle: "Clip nhảy, hậu trường & cập nhật mới nhất",
        },
        lemon8: {
          title: "Nhật Ký Lemon8",
          subtitle: "Outfit, làm đẹp & ảnh xinh mỗi ngày",
        },
        fanSupport: {
          title: "Ủng Hộ & Fan Club",
          subtitle: "Gửi tim và cổ vũ Dolly trong giờ live 💕",
        },
        roomChannel: {
          title: "Kênh Phòng TOP-1919 / top 191",
          subtitle: "Kênh chính thức và highlight sân khấu",
        },
        roomLive: {
          title: "Sân Khấu Live TOP-1919",
          subtitle: "Xem buổi phát sóng trực tiếp của phòng top 191",
        },
      },
    },
    gallery: {
      eyebrow: "BỘ SƯU TẬP CHÍNH THỨC",
      title: "Official Moments",
      subtitle:
        "Khoảnh khắc tỏa sáng trên sân khấu và hậu trường siêu dễ thương — đồng bộ từ bộ sưu tập của Dolly.",
      liveSyncDrive: "Đồng bộ Google Drive",
      curatedArchive: "Bộ sưu tập chính thức của Dolly",
      allFilter: "Tất cả",
      favoritesFilter: "Yêu thích",
      photosCount: "ảnh",
      tapToView: "Xem ảnh",
      lovedTooltip: "Bỏ thích",
      loveTooltip: "Thả tim",
      emptyFavorites: "Chạm biểu tượng trái tim để lưu khoảnh khắc Dolly bạn yêu thích nhé 💕",
      lightboxSwipeHint: "Vuốt hoặc dùng phím mũi tên để xem ảnh tiếp",
      closeLabel: "Đóng",
      captions: {
        moment1: "Nháy mắt thả tim má siêu đáng yêu trước giờ diễn 💕",
        moment2: "Năng lượng rực rỡ trên sân khấu TOP-1919 ✨",
        moment3: "Váy đen nơ trắng kiêu kỳ sẵn sàng tỏa sáng",
        moment4: "Selfie lung linh dưới ánh đèn hồng sân khấu",
        moment5: "Giơ tay chữ V gửi lời chào hậu trường tới fan ✌️",
        moment6: "Phút nghỉ ngơi lấp lánh sau buổi tập",
      },
    },
    footer: {
      craftedFor: "Cổng Fan Toàn Cầu Chính Thức của VJ Dolly (@naomimouymumu)",
      dailyLiveReminder: "Live mỗi ngày 04:00 - 08:00 AM ICT • @TOP-1919 / top 191",
      backToTop: "Lên đầu trang",
    },
  },

  id: {
    meta: {
      title: "VJ Dolly — Momen Resmi & Portal Penggemar Global",
      description:
        "Portal Penggemar Resmi VJ Dolly (@naomimouymumu), Dance VJ Thailand di bawah @TOP-1919 / top 191.",
    },
    gate: {
      eyebrow: "PORTAL FAN RESMI • THAILAND",
      heading: "Pilih Bahasa Anda",
      subheading:
        "Selamat datang di Official Moments VJ Dolly. Pilih bahasa pilihanmu untuk masuk 💕",
      recommended: "Disarankan",
      enterButton: "Masuk ke Dunia Dolly",
      rememberNote: "Pilihan disimpan otomatis — ubah kapan saja dari bilah atas.",
    },
    nav: {
      moments: "Momen",
      schedule: "Jadwal",
      links: "Tautan",
      language: "Bahasa",
    },
    hero: {
      officialPortal: "OFFICIAL MOMENTS",
      role: "Dance VJ Thailand 🇹🇭",
      bio: "Hai! Aku Dolly 🇹🇭 Dance VJ Thailand. Suka menari & seru-seruan! Yuk dukung dan vibe bareng aku di live 💕",
      liveNowBadge: "SEDANG LIVE • DOLLY",
      liveNowRoomBadge: "SEDANG LIVE • ROOM TOP-1919",
      joinLiveCta: "Masuk Ruang LIVE Dolly",
      joinRoomLiveCta: "Tonton LIVE @TOP-1919",
      visitTikTokCta: "Ikuti @naomimouymumu",
      exploreMoments: "Lihat Momen Resmi",
      offlineStatusPrefix: "Sedang Istirahat",
      nextLivePrefix: "Live Berikutnya",
      nextLiveCountdownLabel: "Dimulai dalam",
      dailyLiveWindowShort: "04:00 - 08:00 AM (Waktu Thailand)",
      hoursShort: "j",
      minutesShort: "m",
      secondsShort: "d",
      activeWindowNote: "Jam Live Rutin Sedang Berlangsung",
    },
    clock: {
      thailandTimeLabel: "Jam Thailand Real-Time",
      bangkokZone: "Bangkok • ICT (UTC+7)",
      regularScheduleTitle: "Jadwal Live Harian",
      dailyLabel: "Live Setiap Hari",
      thailandScheduleLabel: "Waktu Thailand",
      yourLocalTimeLabel: "Waktu Lokal Kamu",
      sameTimezoneNote: "Zona waktumu sama dengan Dolly!",
      nextDayHint: "+1 hari",
      prevDayHint: "-1 hari",
      countdownTitle: "Hitung Mundur Sesi 04:00 AM ICT",
      liveRightNowNote: "Jam live sedang aktif — yuk langsung bergabung!",
    },
    links: {
      sectionEyebrow: "KANAL RESMI",
      sectionTitle: "Terhubung & Seru Bareng Dolly",
      sectionSubtitle:
        "Kanal pribadi resmi VJ Dolly dan kanal ruang agensi TOP-1919 / top 191.",
      personalHubTag: "SOROTAN PRIBADI",
      personalHubTitle: "VJ Dolly Hub",
      personalHubDesc:
        "Langsung menuju ruang TikTok LIVE Dolly, klip tarian, dan catatan harian di Lemon8.",
      agencyHubTag: "RUANG & AGENSI",
      agencyHubTitle: "TOP-1919 / top 191",
      agencyHubDesc:
        "Kanal resmi ruang Dance VJ tempat Dolly tampil bersama tim TOP-1919.",
      openAction: "Buka",
      badges: {
        liveSpotlight: "Ruang LIVE",
        official: "Resmi",
        dailyUpdates: "Gaya Hidup",
        agencyRoom: "Ruang Resmi",
      },
      items: {
        tiktokLive: {
          title: "Ruang TikTok LIVE",
          subtitle: "Tonton Dolly menari & ngobrol langsung",
        },
        tiktokProfile: {
          title: "Profil Resmi TikTok",
          subtitle: "Video dance, di balik layar & update",
        },
        lemon8: {
          title: "Diari Lemon8",
          subtitle: "Outfit, tips kecantikan & foto manis",
        },
        fanSupport: {
          title: "Dukungan & Fan Club",
          subtitle: "Kirim cinta & semangat saat live 💕",
        },
        roomChannel: {
          title: "Kanal TOP-1919 / top 191",
          subtitle: "Akun resmi agensi & sorotan panggung",
        },
        roomLive: {
          title: "Panggung Live TOP-1919",
          subtitle: "Saksikan siaran utama ruang top 191",
        },
      },
    },
    gallery: {
      eyebrow: "ARSIP EDITORIAL",
      title: "Official Moments",
      subtitle:
        "Pesona panggung, kedipan manis di belakang layar, dan kenangan spesial — tersinkron dari koleksi Dolly.",
      liveSyncDrive: "Sinkron Google Drive",
      curatedArchive: "Koleksi Resmi Dolly",
      allFilter: "Semua Momen",
      favoritesFilter: "Disukai",
      photosCount: "foto",
      tapToView: "Lihat",
      lovedTooltip: "Hapus suka",
      loveTooltip: "Beri hati",
      emptyFavorites: "Ketuk ikon hati di foto mana saja untuk menyimpan momen Dolly favoritmu 💕",
      lightboxSwipeHint: "Geser atau gunakan tombol panah untuk berpindah foto",
      closeLabel: "Tutup",
      captions: {
        moment1: "Kedipan manis & hati pipi sebelum tampil 💕",
        moment2: "Energi panggung merah-hitam di TOP-1919 ✨",
        moment3: "Gaun pita hitam elegan siap menari",
        moment4: "Selfie bercahaya di bawah lampu panggung pink",
        moment5: "Salam damai manis di belakang panggung untuk fans ✌️",
        moment6: "Momen berkilau saat jeda latihan",
      },
    },
    footer: {
      craftedFor: "Portal Penggemar Global Resmi VJ Dolly (@naomimouymumu)",
      dailyLiveReminder: "Live Harian 04:00 - 08:00 AM ICT • @TOP-1919 / top 191",
      backToTop: "Kembali ke atas",
    },
  },
};

const CORE_DICTIONARIES: Record<CoreLang, Dictionary> = (
  Object.keys(RAW_DICTIONARIES) as CoreLang[]
).reduce(
  (acc, lang) => {
    acc[lang] = {
      ...RAW_DICTIONARIES[lang],
      nav: {
        ...RAW_DICTIONARIES[lang].nav,
        ...PWA_NAV_EXTRA[lang],
        about: PAGES_EXTRA_COPY[lang].navAbout,
        settings: PAGES_EXTRA_COPY[lang].navSettings,
      },
      links: {
        ...RAW_DICTIONARIES[lang].links,
        items: {
          ...RAW_DICTIONARIES[lang].links.items,
          fanSupport: COIN_SUPPORT_COPY[lang],
        },
      },
      pwa: PWA_DICTIONARIES[lang],
    };
    return acc;
  },
  {} as Record<CoreLang, Dictionary>
);

export const DICTIONARIES: Record<SupportedLang, Dictionary> = {
  ...CORE_DICTIONARIES,
  ...buildExtraDictionaries(
    CORE_DICTIONARIES.en,
    CORE_DICTIONARIES.th,
    CORE_DICTIONARIES.zh,
    CORE_DICTIONARIES.id
  ),
};

