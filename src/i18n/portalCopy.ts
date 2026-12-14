import type { SupportedLang } from "./types";

export interface PortalUiCopy {
  navVideoCall: string;
  navProfile: string;
  heroVideoCallCta: string;
  introVideoEyebrow: string;
  introVideoTitle: string;
  introVideoSubtitle: string;
  introVerifiedBadge: string;
  introTapUnmute: string;
  introTapMute: string;
  homeCallCardBadge: string;
  homeCallCardTitle: string;
  homeCallCardDesc: string;
  homeCallCardCta: string;
  homeViewAllMoments: string;
  homeInstallTitle: string;
  homeInstallSubtitle: string;
  homeInstallCta: string;
  homeInstallIosTitle: string;
  homeInstallIosSteps: string;
  homeInstallAndroidTitle: string;
  homeInstallAndroidSteps: string;
  homeInstallWebNote: string;
  telegramTitle: string;
  telegramBadge: string;
  telegramDesc: string;
  telegramCta: string;
  telegramShortBtn: string;
  galleryPhotosFilter: string;
  galleryVideosFilter: string;
  callLobbyEyebrow: string;
  callLobbyTitle: string;
  callLobbySubtitle: string;
  callNicknameLabel: string;
  callNicknamePlaceholder: string;
  callLanguageLabel: string;
  callStartBtn: string;
  callIncomingBanner: string;
  callAnswerNowBtn: string;
  callPrivacyNote: string;
  callNoLoginBadge: string;
  callConnecting: string;
  callRingingDolly: string;
  callRingingFan: string;
  callConnected: string;
  callEnded: string;
  callListening: string;
  callTranslating: string;
  callLiveSubtitlesReady: string;
  callTapUnmuteAudio: string;
  callTypeCaptionPlaceholder: string;
  callBackHome: string;
  callCameraOpening: string;
  callMicPermissionWarn: string;
  callMediaBlockedErr: string;
  profileEyebrow: string;
  profileTitle: string;
  profileGuestBadge: string;
  profileUploadPhoto: string;
  profileNameLabel: string;
  profileNamePlaceholder: string;
  profileBioLabel: string;
  profileBioPlaceholder: string;
  profileSaveBtn: string;
  profileSavedOk: string;
  profileGoVideoCall: string;
  profilePrivacyNote: string;
}

const EN_COPY: PortalUiCopy = {
  navVideoCall: "Video Call",
  navProfile: "Profile",
  heroVideoCallCta: "1-on-1 Video Call",
  introVideoEyebrow: "VERIFIED OFFICIAL MESSAGE",
  introVideoTitle: "Say Hi to VJ Dolly",
  introVideoSubtitle:
    "Watch Dolly's real welcome video straight from Thailand — tap to unmute or jump into a live translated video call.",
  introVerifiedBadge: "Verified Real VJ",
  introTapUnmute: "Tap for Sound",
  introTapMute: "Mute",
  homeCallCardBadge: "DIRECT 1-ON-1 VIDEO CALL",
  homeCallCardTitle: "Live Video Call with Real-Time Translation",
  homeCallCardDesc:
    "No sign-up needed. Speak in your own language — live subtitles translate automatically between your language and Thai.",
  homeCallCardCta: "Start Video Call",
  homeViewAllMoments: "View All Photos & Dance Reels",
  homeInstallTitle: "Install VJ Dolly App on Your Phone",
  homeInstallSubtitle:
    "Use directly on the web or add to your home screen for 1-tap LIVE alerts on iPhone & Android.",
  homeInstallCta: "Install App",
  homeInstallIosTitle: "iPhone (Safari)",
  homeInstallIosSteps: "Tap Share (↑) at bottom → Tap \"Add to Home Screen\" → Add",
  homeInstallAndroidTitle: "Android (Chrome)",
  homeInstallAndroidSteps: "Tap Menu (⋮) → Tap \"Install App\" or \"Add to Home Screen\"",
  homeInstallWebNote: "Works immediately in browser — installing is optional.",
  telegramTitle: "Telegram LIVE Alerts Bot",
  telegramBadge: "Instant Alert",
  telegramDesc: "Get instant phone pings when VJ Dolly or @TOP-1919 goes LIVE.",
  telegramCta: "Open @Family_Dolly_bot",
  telegramShortBtn: "Telegram LIVE Alerts",
  galleryPhotosFilter: "Photos",
  galleryVideosFilter: "Videos",
  callLobbyEyebrow: "INSTANT 1-ON-1 LIVE VIDEO",
  callLobbyTitle: "Video Call VJ Dolly",
  callLobbySubtitle:
    "No account required. Pick your language, enter an optional nickname, and connect directly with real-time two-way subtitle translation.",
  callNicknameLabel: "Your Nickname (Optional)",
  callNicknamePlaceholder: "e.g. Alex, Ken, Mint...",
  callLanguageLabel: "Your Spoken Language (Auto-translates ↔ Thai)",
  callStartBtn: "Start Video Call Now",
  callIncomingBanner: "VJ Dolly is calling you right now!",
  callAnswerNowBtn: "Accept & Connect",
  callPrivacyNote:
    "Private 1-on-1 video call with VJ Dolly only. Instant guest access — no Google sign-in required.",
  callNoLoginBadge: "Instant Guest Access",
  callConnecting: "Connecting...",
  callRingingDolly: "Calling VJ Dolly...",
  callRingingFan: "Calling fan...",
  callConnected: "Connected",
  callEnded: "Call ended",
  callListening: "Listening...",
  callTranslating: "Translating...",
  callLiveSubtitlesReady: "Live translation active",
  callTapUnmuteAudio: "Tap to unmute audio",
  callTypeCaptionPlaceholder: "Optional: type live caption...",
  callBackHome: "Back to home",
  callCameraOpening: "Starting portrait camera & mic...",
  callMicPermissionWarn: "Camera is on, but microphone permission was blocked.",
  callMediaBlockedErr:
    "Please allow camera & microphone access in your browser to start the video call.",
  profileEyebrow: "GUEST FAN CARD",
  profileTitle: "My Fan Profile",
  profileGuestBadge: "Instant Guest",
  profileUploadPhoto: "Upload Photo",
  profileNameLabel: "Nickname (Shown to VJ Dolly during calls)",
  profileNamePlaceholder: "Enter your nickname...",
  profileBioLabel: "Short Greeting (Optional)",
  profileBioPlaceholder: "e.g. Fan from Tokyo! Love your streams 💕",
  profileSaveBtn: "Save Profile",
  profileSavedOk: "Saved!",
  profileGoVideoCall: "Go to Video Call",
  profilePrivacyNote:
    "100% private: only VJ Dolly sees your nickname during your 1-on-1 call. No account sign-in required.",
};

const TH_COPY: PortalUiCopy = {
  navVideoCall: "วิดีโอคอล",
  navProfile: "โปรไฟล์",
  heroVideoCallCta: "วิดีโอคอลกับดอลลี่",
  introVideoEyebrow: "วิดีโอยืนยันตัวตนอย่างเป็นทางการ",
  introVideoTitle: "ทักทายจาก VJ Dolly ตัวจริง",
  introVideoSubtitle:
    "ชมคลิปทักทายจริงจากดอลลี่ — แตะเพื่อเปิดเสียง หรือกดเริ่มวิดีโอคอลแบบแปลภาษาสด 2 ฝั่งได้เลย",
  introVerifiedBadge: "VJ ตัวจริงยืนยันแล้ว",
  introTapUnmute: "แตะเปิดเสียง",
  introTapMute: "ปิดเสียง",
  homeCallCardBadge: "วิดีโอคอลส่วนตัว 1-ต่อ-1",
  homeCallCardTitle: "วิดีโอคอลสดกับดอลลี่ พร้อมซับแปลภาษาแบบเรียลไทม์",
  homeCallCardDesc:
    "ไม่ต้องล็อกอินให้ยุ่งยาก พูดภาษาไหนก็ได้ ระบบแปลเป็นซับไตเติลสด 2 ฝั่งระหว่างภาษาของคุณกับภาษาไทยทันที",
  homeCallCardCta: "เริ่มวิดีโอคอลเลย",
  homeViewAllMoments: "ดูรูปภาพและคลิปเต้นทั้งหมด",
  homeInstallTitle: "ติดตั้งแอป VJ Dolly ไว้บนหน้าจอมือถือ",
  homeInstallSubtitle:
    "ใช้งานผ่านเว็บได้ทันที หรือเพิ่มลงหน้าจอโฮมเพื่อรับแจ้งเตือนไลฟ์สดได้ทั้ง iPhone และ Android",
  homeInstallCta: "ติดตั้งแอป",
  homeInstallIosTitle: "iPhone (Safari)",
  homeInstallIosSteps: "กดปุ่มแชร์ (↑) ด้านล่าง → เลือก \"เพิ่มไปยังหน้าจอโฮม\" → กดเพิ่ม",
  homeInstallAndroidTitle: "Android (Chrome)",
  homeInstallAndroidSteps: "กดเมนู (⋮) มุมขวาบน → เลือก \"ติดตั้งแอป\" หรือ \"เพิ่มลงหน้าจอหลัก\"",
  homeInstallWebNote: "ใช้งานผ่านเว็บได้ทันทีโดยไม่บังคับติดตั้ง",
  telegramTitle: "บอท Telegram แจ้งเตือนไลฟ์สด",
  telegramBadge: "เตือนทันที",
  telegramDesc: "เด้งแจ้งเตือนทันทีเมื่อ VJ Dolly หรือห้อง @TOP-1919 ขึ้นไลฟ์สด",
  telegramCta: "เปิด @Family_Dolly_bot",
  telegramShortBtn: "แจ้งเตือนทาง Telegram",
  galleryPhotosFilter: "รูปภาพ",
  galleryVideosFilter: "วิดีโอ",
  callLobbyEyebrow: "วิดีโอคอลสด 1-ต่อ-1 ทันที",
  callLobbyTitle: "วิดีโอคอลกับ VJ Dolly",
  callLobbySubtitle:
    "ไม่ต้องสมัครหรือล็อกอิน Google — เลือกภาษา ใส่ชื่อเล่น แล้วกดโทรเชื่อมต่อได้ทันทีเหมือน LINE / IG",
  callNicknameLabel: "ชื่อเล่นของคุณ (ไม่บังคับ)",
  callNicknamePlaceholder: "เช่น มินท์, เคน, อเล็กซ์...",
  callLanguageLabel: "ภาษาที่คุณใช้พูด (แปลสดอัตโนมัติ ↔ ไทย)",
  callStartBtn: "เริ่มวิดีโอคอลทันที",
  callIncomingBanner: "VJ Dolly กำลังโทรวิดีโอคอลหาคุณ!",
  callAnswerNowBtn: "รับสายเลย",
  callPrivacyNote:
    "วิดีโอคอลส่วนตัว 1-ต่อ-1 กับ VJ Dolly เท่านั้น เข้าใช้งานแบบ Guest ได้ทันทีไม่ต้องล็อกอิน",
  callNoLoginBadge: "เข้าใช้งานทันทีไม่ต้องล็อกอิน",
  callConnecting: "กำลังเชื่อมต่อ...",
  callRingingDolly: "กำลังโทรหา VJ Dolly...",
  callRingingFan: "กำลังเรียกสายแฟนคลับ...",
  callConnected: "เชื่อมต่อแล้ว",
  callEnded: "วางสายแล้ว",
  callListening: "กำลังฟังเสียง...",
  callTranslating: "กำลังแปลภาษา...",
  callLiveSubtitlesReady: "ระบบแปลภาษาสดพร้อมทำงาน",
  callTapUnmuteAudio: "แตะเพื่อเปิดเสียงอีกฝั่ง",
  callTypeCaptionPlaceholder: "พิมพ์ข้อความแปลสด (ทางเลือก)...",
  callBackHome: "กลับหน้าแรก",
  callCameraOpening: "กำลังเปิดกล้องแนวตั้ง 9:16 และไมโครโฟน...",
  callMicPermissionWarn: "เปิดกล้องได้แล้ว แต่ยังไม่ได้อนุญาตไมโครโฟน",
  callMediaBlockedErr:
    "กรุณากดอนุญาต (Allow) กล้องและไมโครโฟนในเบราว์เซอร์เพื่อเริ่มวิดีโอคอล",
  profileEyebrow: "บัตรแฟนคลับส่วนตัว",
  profileTitle: "โปรไฟล์ของฉัน",
  profileGuestBadge: "ใช้งานแบบ Guest",
  profileUploadPhoto: "อัปโหลดรูป",
  profileNameLabel: "ชื่อเล่น (แสดงให้ VJ Dolly เห็นตอนคอล)",
  profileNamePlaceholder: "ใส่ชื่อเล่นของคุณ...",
  profileBioLabel: "ข้อความทักทายสั้นๆ (ไม่บังคับ)",
  profileBioPlaceholder: "เช่น ชอบดูดอลลี่เต้นมากเลย 💕",
  profileSaveBtn: "บันทึกโปรไฟล์",
  profileSavedOk: "บันทึกเรียบร้อยแล้ว!",
  profileGoVideoCall: "ไปหน้าวิดีโอคอล",
  profilePrivacyNote:
    "ส่วนตัว 100%: มีเพียง VJ Dolly เท่านั้นที่เห็นชื่อของคุณตอนวิดีโอคอล ไม่ต้องผูกบัญชีใดๆ",
};

const ZH_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "视频通话",
  navProfile: "个人资料",
  heroVideoCallCta: "一对一视频通话",
  introVideoEyebrow: "官方本人认证视频",
  introVideoTitle: "来自 VJ Dolly 的问候",
  introVideoSubtitle: "观看 Dolly 来自泰国的真实欢迎视频 — 点击开启声音或直接发起实时翻译视频通话。",
  introVerifiedBadge: "官方本人认证",
  introTapUnmute: "点击开声",
  introTapMute: "静音",
  homeCallCardBadge: "一对一实时视频通话",
  homeCallCardTitle: "实时双语字幕视频通话",
  homeCallCardDesc: "无需登录注册。直接说中文，实时字幕自动互译为泰语与中文。",
  homeCallCardCta: "开始视频通话",
  homeViewAllMoments: "查看全部照片与舞蹈视频",
  homeInstallTitle: "将 VJ Dolly 安装到手机主屏幕",
  homeInstallSubtitle: "可直接在浏览器使用，或添加到主屏幕接收 iPhone / Android 开播提醒。",
  homeInstallCta: "安装应用",
  telegramTitle: "Telegram 开播提醒机器人",
  telegramBadge: "实时提醒",
  telegramDesc: "VJ Dolly 或 @TOP-1919 开播时立即推送到你的手机。",
  telegramCta: "打开 @Family_Dolly_bot",
  telegramShortBtn: "Telegram 开播提醒",
  galleryPhotosFilter: "照片",
  galleryVideosFilter: "视频",
  callLobbyEyebrow: "一对一实时视频",
  callLobbyTitle: "与 VJ Dolly 视频通话",
  callLobbySubtitle: "无需 Google 登录。选择你的语言、输入昵称即可直接连线，支持双向实时字幕翻译。",
  callNicknameLabel: "你的昵称（选填）",
  callNicknamePlaceholder: "例如：小明、Ken...",
  callLanguageLabel: "你的口语语言（自动互译 ↔ 泰语）",
  callStartBtn: "立即开始视频通话",
  callIncomingBanner: "VJ Dolly 正在呼叫你！",
  callAnswerNowBtn: "立即接听",
  callNoLoginBadge: "免登录直接进入",
  callConnecting: "连接中...",
  callRingingDolly: "正在呼叫 VJ Dolly...",
  callConnected: "已连接",
  callEnded: "通话已结束",
  callListening: "正在收音...",
  callTranslating: "正在翻译...",
  callLiveSubtitlesReady: "实时翻译已开启",
  callTapUnmuteAudio: "点击开启对方声音",
  callBackHome: "返回首页",
};

const JA_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "ビデオ通話",
  navProfile: "プロフィール",
  heroVideoCallCta: "1対1 ビデオ通話",
  introVideoEyebrow: "公式本人メッセージ動画",
  introVideoTitle: "VJ Dolly からのご挨拶",
  introVideoSubtitle: "タイからの本人ウェルカム動画をチェック — タップで音声ON、そのままリアルタイム翻訳ビデオ通話へ。",
  introVerifiedBadge: "本人認証済み",
  introTapUnmute: "音声をオン",
  introTapMute: "ミュート",
  homeCallCardBadge: "1対1 ライブビデオ通話",
  homeCallCardTitle: "リアルタイム双方向翻訳ビデオ通話",
  homeCallCardDesc: "ログイン不要。日本語で話すだけで、タイ語と日本語のリアルタイム字幕が自動表示されます。",
  homeCallCardCta: "ビデオ通話を始める",
  homeViewAllMoments: "すべての写真・ダンス動画を見る",
  homeInstallTitle: "VJ Dolly アプリをホーム画面に追加",
  homeInstallSubtitle: "ブラウザですぐ使え、ホーム画面に追加すれば iPhone・Android でライブ通知を受け取れます。",
  homeInstallCta: "アプリをインストール",
  telegramTitle: "Telegram ライブ通知ボット",
  telegramBadge: "即時通知",
  telegramDesc: "VJ Dolly や @TOP-1919 のライブ開始をすぐにお知らせします。",
  telegramCta: "@Family_Dolly_bot を開く",
  telegramShortBtn: "Telegram ライブ通知",
  galleryPhotosFilter: "写真",
  galleryVideosFilter: "動画",
  callLobbyEyebrow: "1対1 ライブビデオ通話",
  callLobbyTitle: "VJ Dolly とビデオ通話",
  callLobbySubtitle: "アカウント不要。言語を選んでニックネームを入力するだけで、双方向リアルタイム字幕付きで通話できます。",
  callStartBtn: "ビデオ通話を開始",
  callIncomingBanner: "VJ Dolly から着信中です！",
  callAnswerNowBtn: "通話に出る",
  callNoLoginBadge: "ログイン不要",
  callConnecting: "接続中...",
  callRingingDolly: "VJ Dolly を呼び出し中...",
  callConnected: "通話中",
  callEnded: "通話終了",
  callListening: "聞き取り中...",
  callTranslating: "翻訳中...",
  callLiveSubtitlesReady: "リアルタイム翻訳オン",
  callTapUnmuteAudio: "タップして音声をオン",
  callBackHome: "ホームへ戻る",
};

const KO_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "영상통화",
  navProfile: "프로필",
  heroVideoCallCta: "1:1 영상통화",
  introVideoEyebrow: "공식 본인 인증 영상",
  introVideoTitle: "VJ Dolly의 인사 영상",
  introVideoSubtitle: "태국에서 보내는 실제 환영 영상을 확인하고 실시간 번역 영상통화로 바로 연결하세요.",
  introVerifiedBadge: "본인 인증 VJ",
  introTapUnmute: "소리 켜기",
  introTapMute: "음소거",
  homeCallCardBadge: "1:1 실시간 영상통화",
  homeCallCardTitle: "실시간 양방향 번역 자막 영상통화",
  homeCallCardDesc: "로그인 필요 없음. 한국어로 말하면 태국어와 한국어 자막이 실시간으로 자동 번역됩니다.",
  homeCallCardCta: "영상통화 시작",
  homeViewAllMoments: "모든 사진 및 댄스 영상 보기",
  homeInstallTitle: "VJ Dolly 앱 홈 화면에 설치",
  homeInstallSubtitle: "웹에서 바로 이용하거나 홈 화면에 추가해 iPhone 및 Android에서 라이브 알림을 받으세요.",
  homeInstallCta: "앱 설치",
  telegramTitle: "Telegram 라이브 알림 봇",
  telegramBadge: "즉시 알림",
  telegramDesc: "VJ Dolly 또는 @TOP-1919 라이브 시작 시 바로 알림을 보내드립니다.",
  telegramCta: "@Family_Dolly_bot 열기",
  telegramShortBtn: "Telegram 라이브 알림",
  galleryPhotosFilter: "사진",
  galleryVideosFilter: "동영상",
  callLobbyEyebrow: "1:1 실시간 영상통화",
  callLobbyTitle: "VJ Dolly와 영상통화",
  callLobbySubtitle: "구글 로그인 불필요. 언어와 닉네임만 입력하면 실시간 양방향 번역 자막으로 바로 연결됩니다.",
  callStartBtn: "영상통화 시작하기",
  callIncomingBanner: "VJ Dolly가 영상통화를 걸고 있어요!",
  callAnswerNowBtn: "통화 수락",
  callNoLoginBadge: "로그인 없이 바로 입장",
  callConnecting: "연결 중...",
  callRingingDolly: "VJ Dolly 연결 중...",
  callConnected: "연결됨",
  callEnded: "통화 종료",
  callListening: "듣는 중...",
  callTranslating: "번역 중...",
  callLiveSubtitlesReady: "실시간 번역 켜짐",
  callTapUnmuteAudio: "탭하여 소리 켜기",
  callBackHome: "홈으로",
};

const AR_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "مكالمة فيديو",
  navProfile: "ملفي",
  heroVideoCallCta: "مكالمة فيديو 1-لـ-1",
  introVideoEyebrow: "فيديو ترحيبي رسمي",
  introVideoTitle: "مرحباً من VJ Dolly",
  introVideoSubtitle:
    "شاهد فيديو الترحيب الحقيقي من Dolly — اضغط لفتح الصوت أو ابدأ مكالمة فيديو مترجمة مباشرة.",
  introVerifiedBadge: "حساب موثق",
  introTapUnmute: "تشغيل الصوت",
  introTapMute: "كتم الصوت",
  homeCallCardBadge: "مكالمة فيديو مباشرة 1-لـ-1",
  homeCallCardTitle: "مكالمة فيديو حية مع ترجمة فورية باللغتين",
  homeCallCardDesc:
    "بدون تسجيل دخول. تحدث بالعربية وستتم الترجمة الفورية بين العربية والتايلاندية مباشرة.",
  homeCallCardCta: "ابدأ مكالمة الفيديو",
  homeViewAllMoments: "عرض جميع الصور ومقاطع الرقص",
  homeInstallTitle: "تثبيت تطبيق VJ Dolly على هاتفك",
  homeInstallSubtitle: "استخدمه على الويب مباشرة أو أضفه إلى الشاشة الرئيسية لتنبيهات البث المباشر.",
  homeInstallCta: "تثبيت التطبيق",
  telegramTitle: "بوت تيليجرام لتنبيهات البث المباشر",
  telegramBadge: "تنبيه فوري",
  telegramDesc: "احصل على تنبيه فوري عند بدء بث VJ Dolly أو غرفة @TOP-1919.",
  telegramCta: "فتح @Family_Dolly_bot",
  telegramShortBtn: "تنبيهات تيليجرام",
  galleryPhotosFilter: "الصور",
  galleryVideosFilter: "الفيديوهات",
  callLobbyEyebrow: "مكالمة فيديو مباشرة",
  callLobbyTitle: "مكالمة فيديو مع VJ Dolly",
  callLobbySubtitle:
    "بدون حساب Google. اختر لغتك وأدخل اسماً مستعاراً للتواصل المباشر مع ترجمة فورية.",
  callStartBtn: "ابدأ مكالمة الفيديو الآن",
  callIncomingBanner: "VJ Dolly تتصل بك الآن!",
  callAnswerNowBtn: "قبول والاتصال",
  callNoLoginBadge: "دخول فوري كضيف",
  callConnecting: "جاري الاتصال...",
  callRingingDolly: "جاري الاتصال بـ VJ Dolly...",
  callConnected: "متصل",
  callEnded: "انتهت المكالمة",
  callListening: "جاري الاستماع...",
  callTranslating: "جاري الترجمة...",
  callLiveSubtitlesReady: "الترجمة الفورية مفعلة",
  callTapUnmuteAudio: "اضغط لتشغيل الصوت",
  callBackHome: "العودة للرئيسية",
};

const DE_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "Videoanruf",
  navProfile: "Profil",
  heroVideoCallCta: "1-zu-1 Videoanruf",
  homeCallCardCta: "Videoanruf starten",
  homeViewAllMoments: "Alle Fotos & Tanzvideos ansehen",
  telegramTitle: "Telegram LIVE-Alarm Bot",
  telegramDesc: "Sofortige Benachrichtigung, wenn VJ Dolly oder @TOP-1919 LIVE geht.",
  telegramShortBtn: "Telegram LIVE-Alarme",
  galleryPhotosFilter: "Fotos",
  galleryVideosFilter: "Videos",
  callLobbyTitle: "Videoanruf mit VJ Dolly",
  callStartBtn: "Videoanruf jetzt starten",
  callListening: "Hört zu...",
  callTranslating: "Übersetzt...",
};

const FR_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "Appel Vidéo",
  navProfile: "Profil",
  heroVideoCallCta: "Appel Vidéo 1-à-1",
  homeCallCardCta: "Lancer l'appel vidéo",
  homeViewAllMoments: "Voir toutes les photos & vidéos",
  telegramTitle: "Bot Telegram Alertes LIVE",
  telegramDesc: "Recevez une alerte instantanée dès que VJ Dolly ou @TOP-1919 est en LIVE.",
  telegramShortBtn: "Alertes Telegram",
  galleryPhotosFilter: "Photos",
  galleryVideosFilter: "Vidéos",
  callLobbyTitle: "Appel Vidéo avec VJ Dolly",
  callStartBtn: "Démarrer l'appel vidéo",
  callListening: "Écoute...",
  callTranslating: "Traduction...",
};

const ES_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "Videollamada",
  navProfile: "Perfil",
  heroVideoCallCta: "Videollamada 1 a 1",
  homeCallCardCta: "Iniciar Videollamada",
  homeViewAllMoments: "Ver todas las fotos y videos",
  telegramTitle: "Bot de Telegram Alertas LIVE",
  telegramDesc: "Recibe alertas al instante cuando VJ Dolly o @TOP-1919 esté en LIVE.",
  telegramShortBtn: "Alertas en Telegram",
  galleryPhotosFilter: "Fotos",
  galleryVideosFilter: "Videos",
  callLobbyTitle: "Videollamada con VJ Dolly",
  callStartBtn: "Iniciar Videollamada Ahora",
  callListening: "Escuchando...",
  callTranslating: "Traduciendo...",
};

const IT_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "Videochiamata",
  navProfile: "Profilo",
  heroVideoCallCta: "Videochiamata 1-a-1",
  homeCallCardCta: "Avvia Videochiamata",
  homeViewAllMoments: "Vedi tutte le foto e i video",
  telegramTitle: "Bot Telegram Avvisi LIVE",
  telegramDesc: "Ricevi un avviso immediato quando VJ Dolly o @TOP-1919 è in LIVE.",
  telegramShortBtn: "Avvisi Telegram",
  galleryPhotosFilter: "Foto",
  galleryVideosFilter: "Video",
  callLobbyTitle: "Videochiamata con VJ Dolly",
  callStartBtn: "Avvia Videochiamata",
  callListening: "In ascolto...",
  callTranslating: "Traduzione...",
};

const RU_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "Видеозвонок",
  navProfile: "Профиль",
  heroVideoCallCta: "Видеозвонок 1-на-1",
  homeCallCardCta: "Начать видеозвонок",
  homeViewAllMoments: "Все фото и танцевальные видео",
  telegramTitle: "Telegram-бот уведомлений LIVE",
  telegramDesc: "Мгновенное уведомление, когда VJ Dolly или @TOP-1919 в эфире LIVE.",
  telegramShortBtn: "Уведомления Telegram",
  galleryPhotosFilter: "Фото",
  galleryVideosFilter: "Видео",
  callLobbyTitle: "Видеозвонок с VJ Dolly",
  callStartBtn: "Начать видеозвонок",
  callListening: "Слушаю...",
  callTranslating: "Перевожу...",
};

const ID_COPY: PortalUiCopy = {
  ...EN_COPY,
  navVideoCall: "Video Call",
  navProfile: "Profil",
  heroVideoCallCta: "Video Call 1-on-1",
  homeCallCardCta: "Mulai Video Call",
  homeViewAllMoments: "Lihat Semua Foto & Video",
  telegramTitle: "Bot Telegram Notifikasi LIVE",
  telegramDesc: "Dapatkan notifikasi langsung saat VJ Dolly atau @TOP-1919 mulai LIVE.",
  telegramShortBtn: "Notifikasi Telegram",
  galleryPhotosFilter: "Foto",
  galleryVideosFilter: "Video",
  callLobbyTitle: "Video Call dengan VJ Dolly",
  callStartBtn: "Mulai Video Call",
  callListening: "Mendengarkan...",
  callTranslating: "Menerjemahkan...",
};

export function getPortalUiCopy(lang: SupportedLang): PortalUiCopy {
  switch (lang) {
    case "th":
      return TH_COPY;
    case "zh-CN":
    case "zh-TW":
      return ZH_COPY;
    case "ja":
      return JA_COPY;
    case "ko":
      return KO_COPY;
    case "ar":
      return AR_COPY;
    case "de":
      return DE_COPY;
    case "fr":
      return FR_COPY;
    case "es":
      return ES_COPY;
    case "it":
      return IT_COPY;
    case "ru":
      return RU_COPY;
    case "id":
      return ID_COPY;
    default:
      return EN_COPY;
  }
}
