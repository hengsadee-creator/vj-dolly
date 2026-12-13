import type { SupportedLang } from "./types";
import { EXTRA_ONBOARDING_COPY } from "./extraLanguages";

type CoreLang = "en" | "th" | "zh" | "ja" | "ko" | "vi" | "id";

export interface OnboardingCopy {
  step1Label: string;
  step2Label: string;
  step3Label: string;
  nextButton: string;
  backButton: string;
  skipAndEnter: string;
  finishButton: string;
  settingsTitle: string;
  settingsButton: string;
  authHeading: string;
  authSubheading: string;
  gmailSignInBtn: string;
  guestContinueBtn: string;
  guestHint: string;
  gmailSignedInAs: string;
  guestBadge: string;
  signOutBtn: string;
  switchToGmailBtn: string;
  gmailSetupNotice: string;
  setupHeading: string;
  setupSubheading: string;
  bgPushTitle: string;
  bgPushDesc: string;
  bgPushEnableBtn: string;
  bgPushActiveBadge: string;
  bgPushServerPending: string;
  installStepTitle: string;
  installStepDesc: string;
  driveAutoSyncBadge: string;
  driveRefreshBtn: string;
  driveRefreshing: string;
}

const CORE_ONBOARDING_COPY: Record<CoreLang, OnboardingCopy> = {
  en: {
    step1Label: "Language",
    step2Label: "Account",
    step3Label: "App & Alerts",
    nextButton: "Continue",
    backButton: "Back",
    skipAndEnter: "Skip for now",
    finishButton: "Enter Dolly's World 💕",
    settingsTitle: "App & Account Settings",
    settingsButton: "Settings",
    authHeading: "Sign in with Gmail (Optional)",
    authSubheading:
      "Connect your Gmail account to sync your fan profile & background LIVE alerts across devices — or continue without Gmail.",
    gmailSignInBtn: "Continue with Google (Gmail)",
    guestContinueBtn: "Continue without Gmail (Guest)",
    guestHint: "No account required — full access to all moments, links & alerts.",
    gmailSignedInAs: "Signed in with Gmail",
    guestBadge: "Guest Fan",
    signOutBtn: "Sign out",
    switchToGmailBtn: "Link Gmail Account",
    gmailSetupNotice:
      "Google OAuth Client ID is not connected on this preview yet — tap Continue without Gmail below to enter right away.",
    setupHeading: "Set Up Your Phone Alerts & App",
    setupSubheading:
      "Turn on background LIVE notifications and install the Web App now so your phone alerts you whenever Dolly or Room @TOP-1919 goes LIVE!",
    bgPushTitle: "Background Phone LIVE Push",
    bgPushDesc:
      "Rings on your phone even when the app is closed when @naomimouymumu or @top1919s starts LIVE.",
    bgPushEnableBtn: "Enable Background LIVE Alerts",
    bgPushActiveBadge: "Background Push Active",
    bgPushServerPending:
      "Permission enabled! Connect VAPID keys on Vercel to broadcast push while the app is closed.",
    installStepTitle: "Download Web App to Phone",
    installStepDesc:
      "Works on iPhone, Samsung, Xiaomi, OPPO & any phone brand — 1 tap from your home screen.",
    driveAutoSyncBadge: "Auto-Sync Google Drive",
    driveRefreshBtn: "Sync Now",
    driveRefreshing: "Syncing...",
  },

  th: {
    step1Label: "เลือกภาษา",
    step2Label: "เข้าสู่ระบบ",
    step3Label: "แอป & แจ้งเตือน",
    nextButton: "ถัดไป",
    backButton: "ย้อนกลับ",
    skipAndEnter: "ข้ามไปก่อน",
    finishButton: "เข้าสู่โลกของดอลลี่ 💕",
    settingsTitle: "ตั้งค่าแอปและบัญชี",
    settingsButton: "ตั้งค่า",
    authHeading: "เข้าสู่ระบบด้วย Gmail (ไม่บังคับ)",
    authSubheading:
      "เชื่อมต่อบัญชี Gmail เพื่อบันทึกโปรไฟล์แฟนคลับและการแจ้งเตือนไลฟ์สด หรือกดเข้าใช้งานแบบไม่ใช้ Gmail ได้ทันที",
    gmailSignInBtn: "เข้าสู่ระบบด้วย Google (Gmail)",
    guestContinueBtn: "เข้าใช้งานแบบไม่ใช้ Gmail",
    guestHint: "ไม่ต้องสมัครสมาชิก ก็ดูภาพ รับแจ้งเตือน และโหลดแอปได้ครบทุกฟีเจอร์",
    gmailSignedInAs: "เข้าสู่ระบบด้วย Gmail แล้ว",
    guestBadge: "แฟนคลับ (ไม่ใช้ Gmail)",
    signOutBtn: "ออกจากระบบ",
    switchToGmailBtn: "เชื่อมต่อบัญชี Gmail",
    gmailSetupNotice:
      "ยังไม่ได้ตั้งค่า Google Client ID บนโฮสต์นี้ — สามารถกด \"เข้าใช้งานแบบไม่ใช้ Gmail\" เพื่อเข้าชมได้ทันทีครับ",
    setupHeading: "ตั้งค่าแจ้งเตือนเบื้องหลัง & โหลดแอป",
    setupSubheading:
      "เปิดรับแจ้งเตือนไลฟ์สดเข้ามือถือไว้ตั้งแต่ตอนนี้เลย เวลา VJ Dolly หรือห้อง @TOP-1919 ขึ้นไลฟ์ โทรศัพท์จะเด้งแจ้งเตือนทันทีแม้ปิดแอปอยู่!",
    bgPushTitle: "แจ้งเตือนไลฟ์เบื้องหลังเข้ามือถือ",
    bgPushDesc:
      "แจ้งเตือนทันทีเมื่อ @naomimouymumu หรือห้อง @top1919s เริ่มไลฟ์ แม้ไม่ได้เปิดเว็บค้างไว้",
    bgPushEnableBtn: "เปิดรับการแจ้งเตือนไลฟ์เบื้องหลัง",
    bgPushActiveBadge: "เปิดแจ้งเตือนเบื้องหลังแล้ว",
    bgPushServerPending:
      "อนุญาตแจ้งเตือนแล้ว! (เปิดใช้ Vercel + VAPID Keys เพื่อให้ยิง Push ตอนปิดแอปได้ 100%)",
    installStepTitle: "ดาวน์โหลดแอปลงหน้าจอมือถือ",
    installStepDesc:
      "ใช้ได้กับมือถือทุกยี่ห้อทั้ง iPhone, Samsung, Xiaomi, OPPO — กดเปิดง่ายเหมือนแอปแท้",
    driveAutoSyncBadge: "อัปเดตอัตโนมัติจาก Google Drive",
    driveRefreshBtn: "เช็กรูปใหม่",
    driveRefreshing: "กำลังซิงก์...",
  },

  zh: {
    step1Label: "语言",
    step2Label: "登录",
    step3Label: "应用与提醒",
    nextButton: "下一步",
    backButton: "上一步",
    skipAndEnter: "暂时跳过",
    finishButton: "进入 Dolly 的世界 💕",
    settingsTitle: "应用与账号设置",
    settingsButton: "设置",
    authHeading: "使用 Gmail 登录（可选）",
    authSubheading:
      "绑定 Gmail 同步您的粉丝资料与后台开播提醒，或直接免登录进入。",
    gmailSignInBtn: "使用 Google (Gmail) 登录",
    guestContinueBtn: "不使用 Gmail 直接进入",
    guestHint: "无需账号即可浏览全部照片、安装应用并接收提醒。",
    gmailSignedInAs: "已登录 Gmail",
    guestBadge: "访客粉丝",
    signOutBtn: "退出登录",
    switchToGmailBtn: "绑定 Gmail",
    gmailSetupNotice:
      "尚未配置 Google Client ID — 请点击下方免 Gmail 直接进入。",
    setupHeading: "一步设置手机提醒与安装应用",
    setupSubheading:
      "立即开启后台开播推送并添加到手机桌面，Dolly 或 @TOP-1919 开播时手机立刻弹出提醒！",
    bgPushTitle: "手机后台开播推送",
    bgPushDesc: "即使关闭网页，@naomimouymumu 或 @top1919s 开播也会推送到手机。",
    bgPushEnableBtn: "开启后台开播推送",
    bgPushActiveBadge: "后台推送已开启",
    bgPushServerPending: "通知权限已开启！在 Vercel 配置 VAPID 即可后台推送。",
    installStepTitle: "安装网页应用到手机",
    installStepDesc: "支持 iPhone 与所有安卓品牌，一键直达桌面图标。",
    driveAutoSyncBadge: "Google Drive 自动同步",
    driveRefreshBtn: "立即同步",
    driveRefreshing: "同步中...",
  },

  ja: {
    step1Label: "言語",
    step2Label: "ログイン",
    step3Label: "アプリ＆通知",
    nextButton: "次へ",
    backButton: "戻る",
    skipAndEnter: "スキップ",
    finishButton: "Dollyの世界へ入る 💕",
    settingsTitle: "アプリ＆アカウント設定",
    settingsButton: "設定",
    authHeading: "Gmailでログイン（任意）",
    authSubheading:
      "Gmailでログインしてファン設定やライブ通知を連携できます。Gmailなしでもそのまま利用可能です。",
    gmailSignInBtn: "Google (Gmail) で続ける",
    guestContinueBtn: "Gmailなしでそのまま進む",
    guestHint: "ログイン不要ですべての機能・写真・通知が使えます。",
    gmailSignedInAs: "Gmailログイン中",
    guestBadge: "ゲストファン",
    signOutBtn: "ログアウト",
    switchToGmailBtn: "Gmailを連携",
    gmailSetupNotice:
      "Google Client ID が未設定のため、下の「Gmailなしで進む」からすぐに入れます。",
    setupHeading: "スマホ通知＆アプリ初期設定",
    setupSubheading:
      "最初にバックグラウンド通知とホーム画面追加を設定しておくと、Dollyや@TOP-1919の配信開始をすぐキャッチできます！",
    bgPushTitle: "バックグラウンド LIVE プッシュ通知",
    bgPushDesc: "アプリを閉じていても配信開始時にスマホへ通知が届きます。",
    bgPushEnableBtn: "バックグラウンド通知をオンにする",
    bgPushActiveBadge: "プッシュ通知オン",
    bgPushServerPending: "通知許可済み！VercelでVAPID設定するとバックグラウンド配信が有効になります。",
    installStepTitle: "スマホにアプリを追加",
    installStepDesc: "iPhone・Android全機種対応。ホーム画面から1タップ起動。",
    driveAutoSyncBadge: "Google Drive 自動同期",
    driveRefreshBtn: "今すぐ同期",
    driveRefreshing: "同期中...",
  },

  ko: {
    step1Label: "언어",
    step2Label: "로그인",
    step3Label: "앱 & 알림",
    nextButton: "다음",
    backButton: "이전",
    skipAndEnter: "건너뛰기",
    finishButton: "Dolly의 세계로 입장 💕",
    settingsTitle: "앱 및 계정 설정",
    settingsButton: "설정",
    authHeading: "Gmail 로그인 (선택 사항)",
    authSubheading:
      "Gmail 계정으로 로그인해 팬 프로필과 백그라운드 알림을 연동하거나, Gmail 없이 바로 입장할 수 있어요.",
    gmailSignInBtn: "Google (Gmail)로 계속하기",
    guestContinueBtn: "Gmail 없이 바로 입장하기",
    guestHint: "계정 없이도 모든 사진, 앱 설치, 라이브 알림을 이용할 수 있어요.",
    gmailSignedInAs: "Gmail 로그인됨",
    guestBadge: "게스트 팬",
    signOutBtn: "로그아웃",
    switchToGmailBtn: "Gmail 연동하기",
    gmailSetupNotice:
      "Google Client ID가 아직 설정되지 않았습니다. 아래 'Gmail 없이 바로 입장하기'를 눌러 주세요.",
    setupHeading: "백그라운드 알림 & 앱 설치",
    setupSubheading:
      "처음부터 백그라운드 라이브 알림과 앱 설치를 켜두면 Dolly 또는 @TOP-1919 방송 시작 시 바로 알려드려요!",
    bgPushTitle: "백그라운드 휴대폰 LIVE 푸시",
    bgPushDesc: "앱이 닫혀 있어도 @naomimouymumu 또는 @top1919s 방송 시 즉시 알림.",
    bgPushEnableBtn: "백그라운드 라이브 알림 켜기",
    bgPushActiveBadge: "백그라운드 푸시 활성",
    bgPushServerPending: "알림 허용 완료! Vercel에 VAPID 키를 넣으면 백그라운드 푸시가 작동합니다.",
    installStepTitle: "스마트폰에 웹 앱 설치",
    installStepDesc: "아이폰·갤럭시 등 모든 기종 지원 — 홈 화면에서 원탭 실행.",
    driveAutoSyncBadge: "Google Drive 자동 동기화",
    driveRefreshBtn: "새로고침",
    driveRefreshing: "동기화 중...",
  },

  vi: {
    step1Label: "Ngôn ngữ",
    step2Label: "Đăng nhập",
    step3Label: "App & Thông báo",
    nextButton: "Tiếp tục",
    backButton: "Quay lại",
    skipAndEnter: "Bỏ qua",
    finishButton: "Vào Thế Giới Của Dolly 💕",
    settingsTitle: "Cài đặt App & Tài khoản",
    settingsButton: "Cài đặt",
    authHeading: "Đăng nhập bằng Gmail (Tùy chọn)",
    authSubheading:
      "Liên kết Gmail để đồng bộ hồ sơ fan & thông báo LIVE chạy nền — hoặc tiếp tục ngay không cần Gmail.",
    gmailSignInBtn: "Tiếp tục với Google (Gmail)",
    guestContinueBtn: "Tiếp tục không cần Gmail",
    guestHint: "Không cần tài khoản — vẫn xem ảnh, tải app và nhận thông báo đầy đủ.",
    gmailSignedInAs: "Đã đăng nhập Gmail",
    guestBadge: "Khách (Không Gmail)",
    signOutBtn: "Đăng xuất",
    switchToGmailBtn: "Liên kết Gmail",
    gmailSetupNotice:
      "Google Client ID chưa được cấu hình — hãy bấm 'Tiếp tục không cần Gmail' để vào ngay.",
    setupHeading: "Cài App & Bật Thông Báo Chạy Nền",
    setupSubheading:
      "Bật thông báo đẩy chạy nền và cài ứng dụng ngay từ đầu để điện thoại báo tức thì khi Dolly hoặc phòng @TOP-1919 lên sóng!",
    bgPushTitle: "Thông báo LIVE chạy nền về máy",
    bgPushDesc: "Báo ngay về điện thoại kể cả khi đã đóng trình duyệt.",
    bgPushEnableBtn: "Bật thông báo LIVE chạy nền",
    bgPushActiveBadge: "Đang bật Push chạy nền",
    bgPushServerPending: "Đã cấp quyền! Thêm VAPID Keys trên Vercel để đẩy thông báo nền 24/7.",
    installStepTitle: "Cài Web App ra màn hình chính",
    installStepDesc: "Tương thích mọi hãng điện thoại iOS & Android.",
    driveAutoSyncBadge: "Tự động đồng bộ Google Drive",
    driveRefreshBtn: "Đồng bộ ngay",
    driveRefreshing: "Đang đồng bộ...",
  },

  id: {
    step1Label: "Bahasa",
    step2Label: "Masuk",
    step3Label: "App & Notifikasi",
    nextButton: "Lanjut",
    backButton: "Kembali",
    skipAndEnter: "Lewati dulu",
    finishButton: "Masuk ke Dunia Dolly 💕",
    settingsTitle: "Pengaturan App & Akun",
    settingsButton: "Pengaturan",
    authHeading: "Masuk dengan Gmail (Opsional)",
    authSubheading:
      "Hubungkan akun Gmail untuk menyimpan profil fan & notifikasi LIVE latar belakang — atau masuk langsung tanpa Gmail.",
    gmailSignInBtn: "Lanjut dengan Google (Gmail)",
    guestContinueBtn: "Masuk Tanpa Gmail (Tamu)",
    guestHint: "Tanpa akun pun tetap bisa akses semua foto, pasang app & aktifkan notifikasi.",
    gmailSignedInAs: "Masuk dengan Gmail",
    guestBadge: "Penggemar Tamu",
    signOutBtn: "Keluar",
    switchToGmailBtn: "Hubungkan Gmail",
    gmailSetupNotice:
      "Google Client ID belum diatur — klik 'Masuk Tanpa Gmail' di bawah untuk langsung masuk.",
    setupHeading: "Atur Notifikasi Latar & Pasang App",
    setupSubheading:
      "Aktifkan push notifikasi latar belakang dan pasang Web App sekarang agar HP langsung berbunyi saat Dolly atau Room @TOP-1919 LIVE!",
    bgPushTitle: "Notifikasi LIVE Latar Belakang",
    bgPushDesc: "Tetap masuk ke HP meski browser ditutup saat @naomimouymumu atau @top1919s LIVE.",
    bgPushEnableBtn: "Aktifkan Notifikasi LIVE Latar",
    bgPushActiveBadge: "Push Latar Aktif",
    bgPushServerPending: "Izin aktif! Tambahkan VAPID Keys di Vercel untuk broadcast saat app tertutup.",
    installStepTitle: "Pasang Web App ke Layar Utama",
    installStepDesc: "Cocok untuk iPhone, Samsung, Xiaomi, OPPO & semua merek HP.",
    driveAutoSyncBadge: "Sinkron Otomatis Google Drive",
    driveRefreshBtn: "Sinkronkan",
    driveRefreshing: "Menyinkronkan...",
  },
};

export const ONBOARDING_COPY: Record<SupportedLang, OnboardingCopy> = {
  ...CORE_ONBOARDING_COPY,
  ...EXTRA_ONBOARDING_COPY,
};

