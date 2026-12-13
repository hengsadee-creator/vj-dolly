import type { SupportedLang } from "./types";

export interface PagesExtraCopy {
  navAbout: string;
  navSettings: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutLead: string;
  storyTitle: string;
  storyBody1: string;
  storyBody2: string;
  stageCardTitle: string;
  stageCardBody: string;
  profileSpecsTitle: string;
  specStageName: string;
  specRole: string;
  specRoom: string;
  specSchedule: string;
  specLocation: string;
  faqTitle: string;
  faqs: Array<{ q: string; a: string }>;
  worldClockTitle: string;
  worldClockSubtitle: string;
  exploreHubTitle: string;
  exploreHubSubtitle: string;
  viewPageCta: string;
  shareCardTitle: string;
  shareCardSubtitle: string;
  copyLinkBtn: string;
  copiedLinkBtn: string;
  shareNativeBtn: string;
}

const DEFAULT_EN_PAGES: PagesExtraCopy = {
  navAbout: "About",
  navSettings: "Settings",
  aboutEyebrow: "OFFICIAL ARTIST PROFILE",
  aboutTitle: "Meet VJ Dolly",
  aboutLead:
    "Charismatic Dance VJ from Thailand performing daily on TikTok LIVE under @TOP-1919 / top 191 — blending energetic choreography, warm fan interactions, and unmistakable dark-pink charm.",
  storyTitle: "Stage Energy & Warm Community",
  storyBody1:
    "Whether you discover Dolly through a TikTok dance clip, Lemon8 lookbook, or Google search, her live room (@naomimouymumu) is built to feel like an intimate, joyful hangout for fans from Thailand, Asia, and around the world.",
  storyBody2:
    "Every morning from 04:00 to 08:00 AM Thailand Time (ICT / UTC+7), Dolly brings high-energy dance performances, interactive song requests, and cheerful chats alongside the official @TOP-1919 / top 191 crew.",
  stageCardTitle: "Official Room: @TOP-1919 / top 191",
  stageCardBody:
    "Performing on the @top1919s dance stage in Thailand, Dolly connects global audiences through live music, expressive stage looks, and real-time dance sets.",
  profileSpecsTitle: "Verified Artist Profile",
  specStageName: "Stage Name",
  specRole: "Category",
  specRoom: "Agency / Room",
  specSchedule: "Daily Live Hours",
  specLocation: "Base",
  faqTitle: "Frequently Asked Questions",
  faqs: [
    {
      q: "What time does VJ Dolly go LIVE on TikTok?",
      a: "VJ Dolly streams daily from 04:00 to 08:00 AM Thailand Time (ICT / UTC+7). Visit the Schedule page to see the exact automatic conversion for your local city.",
    },
    {
      q: "How can I follow VJ Dolly outside of TikTok?",
      a: "You can bookmark or install this official Web App on any phone (iOS or Android), browse her Lemon8 diary (lemon8-app.com/Dolly), and follow her Official Moments gallery synced from Google Drive.",
    },
    {
      q: "How do I get notified on my phone when Dolly or TOP-1919 goes LIVE?",
      a: "Open Settings or the Schedule & Alerts page to install the Web App to your home screen, enable background LIVE notifications, or add the daily 04:00 AM ICT alarm directly to your phone calendar (.ics).",
    },
    {
      q: "How can fans support VJ Dolly during LIVE streams?",
      a: "Fans can join @naomimouymumu/live to cheer, tap likes, share the stream, or recharge TikTok Coins via Dolly's verified official recharge link on the Links page.",
    },
  ],
  worldClockTitle: "Global Fan Showtime Converter",
  worldClockSubtitle:
    "Daily 04:00 – 08:00 AM Thailand Time (ICT) converted for major fan cities worldwide.",
  exploreHubTitle: "Explore VJ Dolly's Official Portal",
  exploreHubSubtitle:
    "Dedicated pages built for fast discovery across search engines and instant mobile browsing.",
  viewPageCta: "Explore",
  shareCardTitle: "Share VJ Dolly's Official Portal",
  shareCardSubtitle:
    "Send this link to friends on LINE, Instagram, X, Facebook, or TikTok so they can find Dolly effortlessly.",
  copyLinkBtn: "Copy Official Link",
  copiedLinkBtn: "Link Copied! 💕",
  shareNativeBtn: "Share Portal",
};

const TH_PAGES: PagesExtraCopy = {
  navAbout: "เกี่ยวกับดอลลี่",
  navSettings: "ตั้งค่า",
  aboutEyebrow: "ประวัติศิลปินอย่างเป็นทางการ",
  aboutTitle: "รู้จักกับ VJ Dolly",
  aboutLead:
    "แดนซ์วีเจสุดคิวท์จากประเทศไทย สังกัดห้อง @TOP-1919 / top 191 ที่พร้อมส่งพลังความสนุก ท่าเต้นสุดปัง และรอยยิ้มอบอุ่นให้แฟนคลับทั่วโลกทุกวัน",
  storyTitle: "เสน่ห์บนสเตจและคอมมูนิตี้สุดอบอุ่น",
  storyBody1:
    "ไม่ว่าคุณจะรู้จักดอลลี่จากคลิปเต้นบน TikTok, ไดอารี่บน Lemon8 หรือค้นหาเจอจาก Google เว็บไซต์ทางการนี้ถูกสร้างขึ้นเพื่อให้แฟนคลับทั้งในไทย เอเชีย และทั่วโลกเข้าถึงทุกช่องทางของ @naomimouymumu ได้ง่ายที่สุดในที่เดียว",
  storyBody2:
    "ทุกเช้าเวลา 04:00 - 08:00 น. (เวลาประเทศไทย ICT / UTC+7) ดอลลี่พร้อมโชว์เต้นสด พูดคุยอย่างเป็นกันเอง และสร้างโมเมนต์สนุกๆ ร่วมกับทีมห้อง @TOP-1919 / top 191",
  stageCardTitle: "ห้องสังกัดทางการ: @TOP-1919 / top 191",
  stageCardBody:
    "โชว์เต้นสดบนเวที @top1919s ประเทศไทย ครบทั้งแสงสี คอสตูมสุดปัง และโชว์ที่สื่อสารกับแฟนๆ ได้ทั่วโลก",
  profileSpecsTitle: "ข้อมูลทางการ (Verified)",
  specStageName: "ชื่อในวงการ",
  specRole: "ตำแหน่ง",
  specRoom: "สังกัด / ห้อง",
  specSchedule: "เวลาไลฟ์ประจำ",
  specLocation: "ประเทศ",
  faqTitle: "คำถามที่พบบ่อย (FAQ)",
  faqs: [
    {
      q: "VJ Dolly ไลฟ์สดบน TikTok กี่โมง?",
      a: "ดอลลี่ไลฟ์ประจำทุกวันเวลา 04:00 - 08:00 น. ตามเวลาประเทศไทย (ICT / UTC+7) โดยแฟนคลับต่างประเทศสามารถดูเวลาที่แปลงเป็นเวลาท้องถิ่นอัตโนมัติได้ที่หน้าตารางไลฟ์",
    },
    {
      q: "ถ้าไม่ได้เปิดแอป TikTok สามารถติดตามดอลลี่จากช่องทางไหนได้บ้าง?",
      a: "สามารถติดตั้งเว็บแอปทางการนี้ลงหน้าจอมือถือ (รองรับทั้ง iPhone และ Android), ติดตาม Lemon8 (lemon8-app.com/Dolly) และชมภาพ Official Moments ที่ซิงก์อัตโนมัติจาก Google Drive ได้เลย",
    },
    {
      q: "ทำอย่างไรให้โทรศัพท์แจ้งเตือนเวลาดอลลี่หรือห้อง TOP-1919 ไลฟ์?",
      a: "กดปุ่ม 'ตั้งค่า' หรือไปที่หน้าตารางไลฟ์และแจ้งเตือน เพื่อติดตั้งแอปลงมือถือ เปิดแจ้งเตือนไลฟ์เบื้องหลัง และเพิ่มปฏิทินแจ้งเตือนทุกวัน (.ics) ลงในเครื่องได้ฟรี",
    },
    {
      q: "แฟนคลับสามารถซัพพอร์ต VJ Dolly ได้อย่างไรบ้าง?",
      a: "เข้ามากดใจ แชร์ไลฟ์ คุยเล่นในห้อง @naomimouymumu/live หรือเติมเหรียญ TikTok Coins ผ่านลิงก์ทางการในหน้าลิงก์เพื่อส่งของขวัญให้ดอลลี่ได้เลย 💕",
    },
  ],
  worldClockTitle: "ตารางเทียบเวลาไลฟ์ทั่วโลก",
  worldClockSubtitle:
    "แปลงเวลาไลฟ์ประจำ 04:00 - 08:00 น. (เวลาไทย) เป็นเวลาของเมืองสำคัญทั่วโลก",
  exploreHubTitle: "สำรวจพอร์ทัลทางการของ VJ Dolly",
  exploreHubSubtitle:
    "แยกหน้าเนื้อหาชัดเจน ค้นหาเจอง่ายบน Google และใช้งานลื่นไหลเหมือนแอปบนมือถือ",
  viewPageCta: "เปิดหน้านี้",
  shareCardTitle: "แชร์เว็บไซต์ทางการของ VJ Dolly",
  shareCardSubtitle:
    "ส่งลิงก์ให้เพื่อนทาง LINE, Instagram, X, Facebook หรือ TikTok เพื่อให้เข้าถึงช่องทางของดอลลี่ได้ง่ายๆ",
  copyLinkBtn: "คัดลอกลิงก์เว็บ",
  copiedLinkBtn: "คัดลอกลิงก์แล้ว! 💕",
  shareNativeBtn: "แชร์ลิงก์เลย",
};

export const PAGES_EXTRA_COPY: Record<SupportedLang, PagesExtraCopy> = {
  en: DEFAULT_EN_PAGES,
  th: TH_PAGES,
  zh: {
    ...DEFAULT_EN_PAGES,
    navAbout: "关于 Dolly",
    navSettings: "设置",
    aboutEyebrow: "官方艺人档案",
    aboutTitle: "认识 VJ Dolly",
    aboutLead:
      "来自泰国的人气舞蹈主播，隶属 @TOP-1919 / top 191，每天用活力舞蹈与甜美笑容陪伴全球粉丝。",
    worldClockTitle: "全球粉丝开播时间对照表",
    exploreHubTitle: "探索 VJ Dolly 官方门户",
    viewPageCta: "立即查看",
    shareCardTitle: "分享 VJ Dolly 官方主页",
    copyLinkBtn: "复制官方链接",
    copiedLinkBtn: "已复制链接 💕",
    shareNativeBtn: "分享给好友",
  },
  "zh-TW": {
    ...DEFAULT_EN_PAGES,
    navAbout: "關於 Dolly",
    navSettings: "設定",
    aboutEyebrow: "官方藝人檔案",
    aboutTitle: "認識 VJ Dolly",
    aboutLead:
      "來自泰國的人氣舞蹈主播，隸屬 @TOP-1919 / top 191，每天以活力舞蹈與甜美笑容陪伴全球粉絲。",
    worldClockTitle: "全球粉絲開播時間對照表",
    exploreHubTitle: "探索 VJ Dolly 官方入口",
    viewPageCta: "立即查看",
    shareCardTitle: "分享 VJ Dolly 官方網站",
    copyLinkBtn: "複製官方連結",
    copiedLinkBtn: "已複製連結 💕",
    shareNativeBtn: "分享給好友",
  },
  ja: {
    ...DEFAULT_EN_PAGES,
    navAbout: "プロフィール",
    navSettings: "設定",
    aboutEyebrow: "公式アーティストプロフィール",
    aboutTitle: "VJ Dolly について",
    aboutLead:
      "@TOP-1919 / top 191 所属・タイのダンスVJ Dolly。毎日のエネルギッシュなダンス配信と温かい交流で世界中のファンを魅了しています。",
    worldClockTitle: "世界主要都市の配信時間一覧",
    exploreHubTitle: "VJ Dolly 公式ポータルを見る",
    viewPageCta: "詳しく見る",
    shareCardTitle: "VJ Dolly 公式サイトをシェア",
    copyLinkBtn: "公式リンクをコピー",
    copiedLinkBtn: "コピーしました 💕",
    shareNativeBtn: "シェアする",
  },
  ko: {
    ...DEFAULT_EN_PAGES,
    navAbout: "소개",
    navSettings: "설정",
    aboutEyebrow: "공식 아티스트 프로필",
    aboutTitle: "VJ Dolly 소개",
    aboutLead:
      "@TOP-1919 / top 191 소속 태국 댄스 VJ Dolly. 매일 에너지 넘치는 댄스 라이브와 따뜻한 소통으로 글로벌 팬들과 함께해요.",
    worldClockTitle: "전 세계 주요 도시 방송 시간표",
    exploreHubTitle: "VJ Dolly 공식 포털 둘러보기",
    viewPageCta: "보러 가기",
    shareCardTitle: "VJ Dolly 공식 사이트 공유하기",
    copyLinkBtn: "공식 링크 복사",
    copiedLinkBtn: "링크 복사 완료 💕",
    shareNativeBtn: "공유하기",
  },
  vi: {
    ...DEFAULT_EN_PAGES,
    navAbout: "Giới thiệu",
    navSettings: "Cài đặt",
    aboutEyebrow: "HỒ SƠ NGHỆ SĨ CHÍNH THỨC",
    aboutTitle: "Giới thiệu về VJ Dolly",
    aboutLead:
      "Dance VJ đầy năng lượng đến từ Thái Lan trực thuộc @TOP-1919 / top 191, mang đến những màn vũ đạo cuốn hút mỗi ngày.",
    worldClockTitle: "Bảng Giờ Live Theo Thành Phố Toàn Cầu",
    exploreHubTitle: "Khám Phá Cổng Thông Tin VJ Dolly",
    viewPageCta: "Khám phá",
    shareCardTitle: "Chia Sẻ Trang Chính Thức Của VJ Dolly",
    copyLinkBtn: "Sao chép liên kết",
    copiedLinkBtn: "Đã sao chép! 💕",
    shareNativeBtn: "Chia sẻ",
  },
  id: {
    ...DEFAULT_EN_PAGES,
    navAbout: "Tentang",
    navSettings: "Pengaturan",
    aboutEyebrow: "PROFIL RESMI ARTIS",
    aboutTitle: "Kenalan dengan VJ Dolly",
    aboutLead:
      "Dance VJ Thailand di bawah @TOP-1919 / top 191 yang menghadirkan tarian energik dan interaksi hangat bersama penggemar global setiap hari.",
    worldClockTitle: "Jadwal Live di Kota-Kota Dunia",
    exploreHubTitle: "Jelajahi Portal Resmi VJ Dolly",
    viewPageCta: "Lihat",
    shareCardTitle: "Bagikan Portal Resmi VJ Dolly",
    copyLinkBtn: "Salin Tautan Resmi",
    copiedLinkBtn: "Tautan Disalin! 💕",
    shareNativeBtn: "Bagikan",
  },
  ms: {
    ...DEFAULT_EN_PAGES,
    navAbout: "Tentang",
    navSettings: "Tetapan",
    aboutEyebrow: "PROFIL ARTIS RASMI",
    aboutTitle: "Kenali VJ Dolly",
    aboutLead:
      "Dance VJ dari Thailand di bawah @TOP-1919 / top 191 — menyajikan persembahan tarian bertenaga dan interaksi mesra setiap hari.",
    worldClockTitle: "Jadual Live Mengikut Bandar Dunia",
    exploreHubTitle: "Terokai Portal Rasmi VJ Dolly",
    viewPageCta: "Terokai",
    shareCardTitle: "Kongsi Portal Rasmi VJ Dolly",
    copyLinkBtn: "Salin Pautan Rasmi",
    copiedLinkBtn: "Pautan Disalin! 💕",
    shareNativeBtn: "Kongsi",
  },
  tl: {
    ...DEFAULT_EN_PAGES,
    navAbout: "Tungkol",
    navSettings: "Settings",
    aboutEyebrow: "OPISYAL NA PROFILE",
    aboutTitle: "Kilalanin si VJ Dolly",
    aboutLead:
      "Dance VJ mula Thailand sa ilalim ng @TOP-1919 / top 191 — hatid ay masiglang sayaw at masayang kwentuhan sa mga fans sa buong mundo araw-araw.",
    worldClockTitle: "Oras ng Live sa Mga Lungsod sa Mundo",
    exploreHubTitle: "Tuklasin ang Opisyal na Portal ni VJ Dolly",
    viewPageCta: "Tingnan",
    shareCardTitle: "I-share ang Opisyal na Portal ni VJ Dolly",
    copyLinkBtn: "Kopyahin ang Link",
    copiedLinkBtn: "Nakopya na! 💕",
    shareNativeBtn: "I-share",
  },
  es: {
    ...DEFAULT_EN_PAGES,
    navAbout: "Sobre Dolly",
    navSettings: "Ajustes",
    aboutEyebrow: "PERFIL OFICIAL DE ARTISTA",
    aboutTitle: "Conoce a VJ Dolly",
    aboutLead:
      "Dance VJ de Tailandia bajo @TOP-1919 / top 191 — coreografías llenas de energía, carisma y cercanía diaria con fans de todo el mundo.",
    worldClockTitle: "Horarios de Transmisión en el Mundo",
    exploreHubTitle: "Explora el Portal Oficial de VJ Dolly",
    viewPageCta: "Explorar",
    shareCardTitle: "Comparte el Portal Oficial de VJ Dolly",
    copyLinkBtn: "Copiar Enlace Oficial",
    copiedLinkBtn: "¡Enlace Copiado! 💕",
    shareNativeBtn: "Compartir",
  },
  lo: {
    ...DEFAULT_EN_PAGES,
    navAbout: "ກ່ຽວກັບດອລລີ່",
    navSettings: "ຕັ້ງຄ່າ",
    aboutEyebrow: "ປະຫວັດສິລະປິນຢ່າງເປັນທາງການ",
    aboutTitle: "ຮູ້ຈັກກັບ VJ Dolly",
    aboutLead:
      "Dance VJ ສຸດໜ້າຮັກຈາກປະເທດໄທ ສັງກັດຫ້ອງ @TOP-1919 / top 191 ພ້ອມສົ່ງຄວາມມ່ວນ ແລະ ການເຕັ້ນສຸດປັງໃຫ້ແຟນຄລັບທົ່ວໂລກທຸກມື້.",
    worldClockTitle: "ຕາຕະລາງທຽບເວລາໄລຟ໌ທົ່ວໂລກ",
    exploreHubTitle: "ສຳຫຼວດເວັບໄຊທາງການຂອງ VJ Dolly",
    viewPageCta: "ເປີດເບິ່ງ",
    shareCardTitle: "ແຊຣ໌ເວັບໄຊທາງການຂອງ VJ Dolly",
    copyLinkBtn: "ຄັດລອກລິ້ງ",
    copiedLinkBtn: "ຄັດລອກແລ້ວ! 💕",
    shareNativeBtn: "ແຊຣ໌ລິ້ງ",
  },
};
