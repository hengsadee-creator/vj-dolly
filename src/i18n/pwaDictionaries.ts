import type { Dictionary } from "./types";

type CoreLang = "en" | "th" | "zh-CN" | "ja" | "ko" | "id";

export const PWA_NAV_EXTRA: Record<
  CoreLang,
  Pick<Dictionary["nav"], "home" | "alerts" | "installApp">
> = {
  en: { home: "Home", alerts: "Alerts", installApp: "Get App" },
  th: { home: "หน้าแรก", alerts: "แจ้งเตือน", installApp: "โหลดแอป" },
  "zh-CN": { home: "首页", alerts: "提醒", installApp: "安装应用" },
  ja: { home: "ホーム", alerts: "通知", installApp: "アプリ追加" },
  ko: { home: "홈", alerts: "알림", installApp: "앱 설치" },
  id: { home: "Beranda", alerts: "Notifikasi", installApp: "Pasang App" },
};

export const COIN_SUPPORT_COPY: Record<
  CoreLang,
  { title: string; subtitle: string }
> = {
  en: {
    title: "Recharge TikTok Coins • Support Dolly",
    subtitle: "Top up TikTok Coins via official link to send live gifts 💕",
  },
  th: {
    title: "เติมเหรียญ TikTok Coins • ซัพพอร์ตดอลลี่",
    subtitle: "เติมเหรียญติ๊กต๊อกผ่านลิงก์ทางการ สะดวก คุ้ม และช่วยซัพพอร์ตดอลลี่ 💕",
  },
  "zh-CN": {
    title: "充值 TikTok 金币 • 应援 Dolly",
    subtitle: "通过官方链接充值金币，在直播间为 Dolly 送礼加油 💕",
  },
  ja: {
    title: "TikTokコインチャージ • Dollyを応援",
    subtitle: "公式リンクからコインをチャージしてライブで応援しよう 💕",
  },
  ko: {
    title: "TikTok 코인 충전 • Dolly 응원하기",
    subtitle: "공식 링크로 코인을 충전하고 라이브에서 Dolly를 응원해 주세요 💕",
  },
  id: {
    title: "Isi Koin TikTok • Dukung Dolly",
    subtitle: "Top up koin TikTok lewat link resmi untuk kirim gift saat live 💕",
  },
};

export const PWA_DICTIONARIES: Record<CoreLang, Dictionary["pwa"]> = {
  en: {
    eyebrow: "WEB APP & LIVE ALERTS",
    title: "Install App & Never Miss a Live",
    subtitle:
      "Add VJ Dolly directly to your home screen on any phone (iOS, Android, Huawei) and get instant alerts when Dolly or Room @TOP-1919 goes LIVE.",
    installCardTitle: "Download VJ Dolly Web App",
    installCardDesc:
      "Works on every phone brand — zero App Store download needed. Launches full-screen with Dolly's icon.",
    installButtonNow: "Install App Now",
    installButtonGuide: "How to Install on Phone",
    installedBadge: "App Installed ✨",
    supportedDevicesNote: "Supports iPhone (iOS), Samsung, Xiaomi, OPPO, Vivo & Desktop",
    tiktokInAppHint:
      "Opened inside TikTok? Tap ⋯ (top-right) → Open in Safari / Chrome to install the app.",
    guideModalTitle: "Add VJ Dolly to Home Screen",
    guideModalSubtitle:
      "Install in 2 quick taps — works on every phone model with no storage bloat.",
    iosStep1: "1. Tap the Share button (⎋) at the bottom of Safari.",
    iosStep2: "2. Scroll down and tap \"Add to Home Screen\".",
    iosStep3: "3. Tap \"Add\" — VJ Dolly's app icon appears right on your home screen!",
    androidStep1: "1. Tap the browser menu (⋮) at the top-right in Chrome / Samsung Internet.",
    androidStep2: "2. Tap \"Install app\" or \"Add to Home screen\".",
    gotItButton: "Got it 💕",
    alertsCardTitle: "Phone LIVE Notifications",
    alertsCardDesc:
      "Get notified on your phone when VJ Dolly (@naomimouymumu) or Room @TOP-1919 / top 191 starts streaming.",
    enableAlertsBtn: "Turn On Phone Notifications",
    alertsEnabledBadge: "Alerts Active",
    alertsBlockedNote:
      "Notifications are currently blocked in browser settings — allow notifications for this site to receive phone alerts.",
    alertsIosInstallFirst:
      "On iPhone/iPad: Add this Web App to your Home Screen first, then open it to enable native iOS notifications!",
    toggleDollyTitle: "VJ Dolly LIVE Alert",
    toggleDollyDesc: "Notify me when @naomimouymumu goes LIVE",
    toggleRoomTitle: "Room @TOP-1919 / top 191 Alert",
    toggleRoomDesc: "Notify me when @top1919s room stage goes LIVE",
    togglePreLiveTitle: "Daily 04:00 AM ICT Reminder",
    togglePreLiveDesc: "Alert 15 min before regular daily showtime",
    testDollyBtn: "Test Dolly LIVE Alert",
    testRoomBtn: "Test TOP-1919 Alert",
    testSentToast: "Live alert preview triggered!",
    calendarBtn: "Add Daily Live Alarm to Phone Calendar (.ics)",
    calendarHint: "Works offline on every iPhone & Android — alerts 15m before 04:00 AM TH daily.",
    liveToastDollyTitle: "🔴 VJ Dolly is LIVE Now! 💕",
    liveToastDollyBody: "@naomimouymumu just went LIVE on TikTok! Come dance & vibe together.",
    liveToastRoomTitle: "✨ Room @TOP-1919 / top 191 is LIVE!",
    liveToastRoomBody: "Main Dance VJ stage (@top1919s) is live right now — tap to watch!",
    openLiveNow: "Join LIVE",
  },

  th: {
    eyebrow: "เว็บแอป & แจ้งเตือนไลฟ์สด",
    title: "โหลดเป็นแอปติดมือถือ พร้อมแจ้งเตือนทุกไลฟ์",
    subtitle:
      "ติดตั้งแอป VJ Dolly ลงหน้าจอมือถือได้ทุกรุ่นทุกยี่ห้อ (iPhone, Samsung, Xiaomi, OPPO ฯลฯ) และรับแจ้งเตือนทันทีเมื่อดอลลี่หรือห้อง @TOP-1919 กำลังไลฟ์",
    installCardTitle: "ดาวน์โหลดเว็บแอป VJ Dolly",
    installCardDesc:
      "รองรับมือถือทุกยี่ห้อ ไม่ต้องโหลดผ่านสโตร์ กดครั้งเดียวได้ไอคอนรูปดอลลี่ขึ้นหน้าจอเหมือนแอปแท้",
    installButtonNow: "ติดตั้งแอปลงมือถือเลย",
    installButtonGuide: "วิธีติดตั้งลงหน้าจอมือถือ",
    installedBadge: "ติดตั้งแอปแล้ว ✨",
    supportedDevicesNote: "รองรับ iPhone (iOS), Samsung, Xiaomi, OPPO, Vivo และคอมพิวเตอร์",
    tiktokInAppHint:
      "เปิดลิงก์จากใน TikTok อยู่ใช่ไหม? กดจุด 3 จุด (⋯) มุมขวาบน → เลือก \"เปิดในเบราว์เซอร์ (Safari / Chrome)\" เพื่อติดตั้งแอป",
    guideModalTitle: "วิธีติดตั้งแอป VJ Dolly ลงมือถือ",
    guideModalSubtitle:
      "ทำตามแค่ 2-3 ขั้นตอนง่ายๆ ใช้ได้กับมือถือทุกยี่ห้อ ไม่เปลืองพื้นที่เครื่อง",
    iosStep1: "1. สำหรับ iPhone (Safari): กดปุ่ม \"แชร์\" (สี่เหลี่ยมมีลูกศรชี้ขึ้น ⎋) ด้านล่างหน้าจอ",
    iosStep2: "2. เลื่อนลงแล้วกด \"เพิ่มไปยังหน้าจอโฮม\" (Add to Home Screen)",
    iosStep3: "3. กด \"เพิ่ม\" — ไอคอนแอป VJ Dolly จะขึ้นบนหน้าจอมือถือทันที!",
    androidStep1: "1. สำหรับ Android (Chrome / Samsung): กดปุ่มเมนู (⋮) มุมขวาบน",
    androidStep2: "2. กด \"ติดตั้งแอป\" (Install app) หรือ \"เพิ่มลงในหน้าจอหลัก\"",
    gotItButton: "เข้าใจแล้ว 💕",
    alertsCardTitle: "แจ้งเตือนไลฟ์สดเข้ามือถือ",
    alertsCardDesc:
      "รับแจ้งเตือนบนโทรศัพท์เมื่อ VJ Dolly (@naomimouymumu) หรือห้อง @TOP-1919 / top 191 เริ่มไลฟ์สด",
    enableAlertsBtn: "เปิดรับการแจ้งเตือนบนมือถือ",
    alertsEnabledBadge: "เปิดแจ้งเตือนแล้ว",
    alertsBlockedNote:
      "เบราว์เซอร์ปิดการแจ้งเตือนไว้ — กรุณากดอนุญาต (Allow Notifications) ในตั้งค่าเบราว์เซอร์เพื่อรับการแจ้งเตือน",
    alertsIosInstallFirst:
      "สำหรับ iPhone/iPad: ให้เพิ่มเว็บแอปลงหน้าจอโฮมก่อน แล้วเปิดผ่านไอคอนแอปเพื่อเปิดรับการแจ้งเตือนแบบ iOS แท้ๆ ได้เลย!",
    toggleDollyTitle: "แจ้งเตือนเมื่อ VJ Dolly ไลฟ์",
    toggleDollyDesc: "เตือนทันทีเมื่อ @naomimouymumu เริ่มไลฟ์",
    toggleRoomTitle: "แจ้งเตือนห้อง @TOP-1919 / top 191",
    toggleRoomDesc: "เตือนทันทีเมื่อห้อง @top1919s ขึ้นไลฟ์",
    togglePreLiveTitle: "เตือนก่อนเวลาไลฟ์ประจำ 04:00 น.",
    togglePreLiveDesc: "แจ้งเตือนล่วงหน้า 15 นาทีก่อนไลฟ์ทุกวัน",
    testDollyBtn: "ทดสอบเตือน Dolly ไลฟ์",
    testRoomBtn: "ทดสอบเตือนห้อง TOP-1919",
    testSentToast: "ส่งตัวอย่างการแจ้งเตือนแล้ว!",
    calendarBtn: "เพิ่มแจ้งเตือนไลฟ์ทุกวันลงปฏิทินมือถือ (.ics)",
    calendarHint: "ใช้ได้กับ iPhone & Android ทุกเครื่อง เตือนอัตโนมัติ 03:45 น. ทุกวันแม้ปิดแอปอยู่",
    liveToastDollyTitle: "🔴 VJ Dolly กำลังไลฟ์อยู่! 💕",
    liveToastDollyBody: "ดอลลี่ (@naomimouymumu) ขึ้นไลฟ์บน TikTok แล้ว รีบเข้าห้องมาเชียร์กันเลย!",
    liveToastRoomTitle: "✨ ห้อง @TOP-1919 / top 191 กำลังไลฟ์!",
    liveToastRoomBody: "เวทีหลักห้อง @top1919s กำลังไลฟ์สดอยู่ตอนนี้ กดเข้าชมได้เลย!",
    openLiveNow: "เข้าห้องไลฟ์เลย",
  },

  "zh-CN": {
    eyebrow: "网页应用与开播提醒",
    title: "安装到手机桌面，不错过每场直播",
    subtitle:
      "支持所有品牌手机（iPhone、安卓、华为等）一键添加到桌面，Dolly 或 @TOP-1919 房间开播立即提醒。",
    installCardTitle: "下载 VJ Dolly 网页应用",
    installCardDesc:
      "全机型通用，无需应用商店下载，直接生成 Dolly 专属桌面图标全屏打开。",
    installButtonNow: "立即安装应用",
    installButtonGuide: "查看手机安装教程",
    installedBadge: "已安装应用 ✨",
    supportedDevicesNote: "支持 iPhone (iOS)、三星、小米、OPPO、Vivo 及电脑端",
    tiktokInAppHint:
      "在 TikTok 内置浏览器打开？请点击右上角 ⋯ → 在 Safari / Chrome 中打开即可安装。",
    guideModalTitle: "将 VJ Dolly 添加到主屏幕",
    guideModalSubtitle: "仅需两步即可拥有专属粉丝 App，不占手机内存。",
    iosStep1: "1. iPhone (Safari)：点击底部“分享”按钮 (⎋)。",
    iosStep2: "2. 向下滑动并点击“添加到主屏幕”。",
    iosStep3: "3. 点击“添加”，VJ Dolly 图标即刻出现在桌面！",
    androidStep1: "1. 安卓 (Chrome)：点击右上角菜单 (⋮)。",
    androidStep2: "2. 点击“安装应用”或“添加到主屏幕”。",
    gotItButton: "知道了 💕",
    alertsCardTitle: "手机开播通知提醒",
    alertsCardDesc:
      "当 VJ Dolly (@naomimouymumu) 或 @TOP-1919 / top 191 直播间开播时推送通知到手机。",
    enableAlertsBtn: "开启手机开播提醒",
    alertsEnabledBadge: "提醒已开启",
    alertsBlockedNote: "浏览器当前已拦截通知，请在网站设置中允许通知权限。",
    alertsIosInstallFirst:
      "iPhone 用户提示：请先将本应用添加到主屏幕，从桌面图标打开即可开启 iOS 原生推送！",
    toggleDollyTitle: "VJ Dolly 开播提醒",
    toggleDollyDesc: "@naomimouymumu 开播时通知我",
    toggleRoomTitle: "@TOP-1919 / top 191 房间提醒",
    toggleRoomDesc: "@top1919s 主舞团直播间开播时通知我",
    togglePreLiveTitle: "每日 04:00 AM (泰国时间) 预告",
    togglePreLiveDesc: "常规开播前 15 分钟自动提醒",
    testDollyBtn: "测试 Dolly 开播提醒",
    testRoomBtn: "测试 TOP-1919 提醒",
    testSentToast: "已发送测试通知！",
    calendarBtn: "添加每日开播提醒到手机日历 (.ics)",
    calendarHint: "支持所有 iPhone 和安卓，关闭网页也能每天准时提前 15 分钟提醒。",
    liveToastDollyTitle: "🔴 VJ Dolly 正在直播！💕",
    liveToastDollyBody: "@naomimouymumu 已经在 TikTok 开播啦，快来一起互动吧！",
    liveToastRoomTitle: "✨ @TOP-1919 / top 191 正在直播！",
    liveToastRoomBody: "@top1919s 官方舞团直播间已开播，点击立即观看！",
    openLiveNow: "进入直播间",
  },

  ja: {
    eyebrow: "WEBアプリ＆ライブ通知",
    title: "スマホにアプリ追加して配信を見逃さない",
    subtitle:
      "iPhone・Androidすべての機種に対応。ホーム画面に追加して、Dollyや@TOP-1919のライブ開始通知を受け取ろう。",
    installCardTitle: "VJ Dolly Webアプリをインストール",
    installCardDesc:
      "アプリストア不要で全スマホ対応。Dollyのアイコンでフルスクリーン起動できます。",
    installButtonNow: "今すぐアプリをインストール",
    installButtonGuide: "スマホへの追加方法を見る",
    installedBadge: "インストール済み ✨",
    supportedDevicesNote: "iPhone (iOS)・Galaxy・Xperia・Pixel・PCすべて対応",
    tiktokInAppHint:
      "TikTok内ブラウザで開いていますか？右上の ⋯ →「Safari / Chromeで開く」からインストールできます。",
    guideModalTitle: "ホーム画面にVJ Dollyを追加",
    guideModalSubtitle: "かんたん2ステップでアプリのように使えます。",
    iosStep1: "1. iPhone (Safari): 画面下の共有ボタン (⎋) をタップ。",
    iosStep2: "2. 下へスクロールして「ホーム画面に追加」をタップ。",
    iosStep3: "3.「追加」をタップするとホーム画面にVJ Dollyアイコンが登場！",
    androidStep1: "1. Android (Chrome): 右上のメニュー (⋮) をタップ。",
    androidStep2: "2.「アプリをインストール」または「ホーム画面に追加」をタップ。",
    gotItButton: "わかりました 💕",
    alertsCardTitle: "スマホ LIVE通知センター",
    alertsCardDesc:
      "VJ Dolly (@naomimouymumu) や @TOP-1919 / top 191 がライブを始めたらスマホへ通知。",
    enableAlertsBtn: "スマホ通知をオンにする",
    alertsEnabledBadge: "通知オン",
    alertsBlockedNote: "ブラウザで通知がブロックされています。サイト設定から許可してください。",
    alertsIosInstallFirst:
      "iPhoneの方は先に「ホーム画面に追加」をして、アイコンから開くとiOS通知が有効になります！",
    toggleDollyTitle: "VJ Dolly ライブ通知",
    toggleDollyDesc: "@naomimouymumu の配信開始を通知",
    toggleRoomTitle: "@TOP-1919 / top 191 ルーム通知",
    toggleRoomDesc: "@top1919s のメインルーム配信を通知",
    togglePreLiveTitle: "毎日 04:00 AM ICT リマインダー",
    togglePreLiveDesc: "レギュラー配信の15分前にリマインド",
    testDollyBtn: "Dolly通知をテスト",
    testRoomBtn: "TOP-1919通知をテスト",
    testSentToast: "テスト通知を送信しました！",
    calendarBtn: "毎日の配信アラームをカレンダーに追加 (.ics)",
    calendarHint: "iPhone・Android全機種対応。アプリを閉じていても毎日15分前に通知。",
    liveToastDollyTitle: "🔴 VJ Dolly がライブ配信中！💕",
    liveToastDollyBody: "@naomimouymumu がTikTokでライブ中！今すぐ応援に行こう。",
    liveToastRoomTitle: "✨ @TOP-1919 / top 191 がライブ配信中！",
    liveToastRoomBody: "@top1919s 公式ルームのステージが配信中！タップして視聴。",
    openLiveNow: "ライブを見る",
  },

  ko: {
    eyebrow: "웹 앱 & 라이브 알림",
    title: "폰에 앱 설치하고 라이브 알림 받기",
    subtitle:
      "아이폰·갤럭시 등 모든 휴대폰에서 바로 홈 화면에 설치하고, Dolly 또는 @TOP-1919 라이브 시작 알림을 받아보세요.",
    installCardTitle: "VJ Dolly 웹 앱 다운로드",
    installCardDesc:
      "스토어 설치 없이 모든 스마트폰 지원! Dolly 아이콘으로 앱처럼 전체 화면 실행.",
    installButtonNow: "지금 앱 설치하기",
    installButtonGuide: "휴대폰 설치 방법 보기",
    installedBadge: "앱 설치 완료 ✨",
    supportedDevicesNote: "iPhone (iOS), 삼성 갤럭시, 샤오미, 픽셀 & PC 지원",
    tiktokInAppHint:
      "틱톡 앱 안에서 열었나요? 우측 상단 ⋯ → Safari / Chrome으로 열기를 누르면 설치할 수 있어요.",
    guideModalTitle: "홈 화면에 VJ Dolly 앱 추가",
    guideModalSubtitle: "2단계만으로 모든 스마트폰에 가볍게 설치할 수 있어요.",
    iosStep1: "1. iPhone (Safari): 화면 하단의 공유 버튼 (⎋)을 누르세요.",
    iosStep2: "2. 아래로 내려 '홈 화면에 추가'를 선택하세요.",
    iosStep3: "3. '추가'를 누르면 홈 화면에 VJ Dolly 앱 아이콘이 생겨요!",
    androidStep1: "1. Android (Chrome): 우측 상단 메뉴 (⋮)를 누르세요.",
    androidStep2: "2. '앱 설치' 또는 '홈 화면에 추가'를 선택하세요.",
    gotItButton: "확인했어요 💕",
    alertsCardTitle: "휴대폰 라이브 알림 설정",
    alertsCardDesc:
      "VJ Dolly (@naomimouymumu) 또는 @TOP-1919 / top 191 방송이 시작되면 휴대폰으로 알려드려요.",
    enableAlertsBtn: "휴대폰 알림 켜기",
    alertsEnabledBadge: "알림 켜짐",
    alertsBlockedNote: "브라우저에서 알림이 차단되어 있습니다. 사이트 설정에서 허용해 주세요.",
    alertsIosInstallFirst:
      "iPhone 사용자는 먼저 홈 화면에 앱을 추가한 뒤 아이콘으로 열면 iOS 알림을 받을 수 있어요!",
    toggleDollyTitle: "VJ Dolly 라이브 알림",
    toggleDollyDesc: "@naomimouymumu 라이브 시작 시 알림",
    toggleRoomTitle: "@TOP-1919 / top 191 룸 알림",
    toggleRoomDesc: "@top1919s 공식 룸 방송 시작 시 알림",
    togglePreLiveTitle: "매일 04:00 AM ICT 사전 알림",
    togglePreLiveDesc: "정규 방송 15분 전 미리 알림",
    testDollyBtn: "Dolly 알림 테스트",
    testRoomBtn: "TOP-1919 알림 테스트",
    testSentToast: "테스트 알림을 보냈어요!",
    calendarBtn: "매일 라이브 알람을 캘린더에 추가 (.ics)",
    calendarHint: "아이폰·안드로이드 모두 지원 — 앱이 꺼져 있어도 매일 15분 전 자동 알림.",
    liveToastDollyTitle: "🔴 VJ Dolly 지금 라이브 중! 💕",
    liveToastDollyBody: "@naomimouymumu 틱톡 라이브가 시작되었어요! 지금 바로 놀러 오세요.",
    liveToastRoomTitle: "✨ @TOP-1919 / top 191 라이브 중!",
    liveToastRoomBody: "@top1919s 메인 댄스 스테이지가 방송 중이에요! 탭해서 시청하세요.",
    openLiveNow: "라이브 입장",
  },

  id: {
    eyebrow: "WEB APP & NOTIFIKASI LIVE",
    title: "Pasang Aplikasi & Jangan Lewatkan Live",
    subtitle:
      "Pasang langsung ke layar utama di semua merek HP (iPhone, Samsung, Xiaomi, OPPO, Vivo) dan dapatkan notifikasi saat Dolly atau Room @TOP-1919 sedang LIVE.",
    installCardTitle: "Unduh Web App VJ Dolly",
    installCardDesc:
      "Berjalan di semua merek HP tanpa perlu Play Store / App Store — langsung tampil penuh dengan ikon Dolly.",
    installButtonNow: "Pasang Aplikasi Sekarang",
    installButtonGuide: "Cara Pasang di HP",
    installedBadge: "Aplikasi Terpasang ✨",
    supportedDevicesNote: "Mendukung iPhone (iOS), Samsung, Xiaomi, OPPO, Vivo & Desktop",
    tiktokInAppHint:
      "Membuka dari dalam TikTok? Ketuk ⋯ (kanan atas) → Buka di Safari / Chrome untuk memasang aplikasi.",
    guideModalTitle: "Tambahkan VJ Dolly ke Layar Utama",
    guideModalSubtitle: "Cukup 2 langkah cepat — ringan dan cocok untuk semua HP.",
    iosStep1: "1. iPhone (Safari): Ketuk tombol Bagikan (⎋) di bagian bawah layar.",
    iosStep2: "2. Gulir ke bawah lalu pilih \"Tambah ke Layar Utama\".",
    iosStep3: "3. Ketuk \"Tambah\" — ikon aplikasi VJ Dolly langsung muncul di HP-mu!",
    androidStep1: "1. Android (Chrome): Ketuk ikon menu (⋮) di kanan atas.",
    androidStep2: "2. Pilih \"Instal aplikasi\" atau \"Tambahkan ke layar utama\".",
    gotItButton: "Mengerti 💕",
    alertsCardTitle: "Notifikasi LIVE ke HP",
    alertsCardDesc:
      "Dapatkan pemberitahuan di HP saat VJ Dolly (@naomimouymumu) atau Room @TOP-1919 / top 191 mulai live.",
    enableAlertsBtn: "Aktifkan Notifikasi HP",
    alertsEnabledBadge: "Notifikasi Aktif",
    alertsBlockedNote: "Notifikasi diblokir browser — izinkan notifikasi di pengaturan browser untuk menerima alert.",
    alertsIosInstallFirst:
      "Khusus iPhone/iPad: Tambahkan Web App ke Layar Utama terlebih dahulu, lalu buka dari ikonnya untuk mengaktifkan notifikasi iOS!",
    toggleDollyTitle: "Notifikasi VJ Dolly LIVE",
    toggleDollyDesc: "Beri tahu saat @naomimouymumu mulai live",
    toggleRoomTitle: "Notifikasi Room @TOP-1919 / top 191",
    toggleRoomDesc: "Beri tahu saat panggung @top1919s mulai live",
    togglePreLiveTitle: "Pengingat Harian 04:00 AM ICT",
    togglePreLiveDesc: "Ingatkan 15 menit sebelum jadwal live rutin",
    testDollyBtn: "Tes Notif Dolly LIVE",
    testRoomBtn: "Tes Notif TOP-1919",
    testSentToast: "Contoh notifikasi telah dikirim!",
    calendarBtn: "Tambah Alarm Live Harian ke Kalender HP (.ics)",
    calendarHint: "Berfungsi di semua iPhone & Android — otomatis mengingatkan 15 menit sebelum live meski browser ditutup.",
    liveToastDollyTitle: "🔴 VJ Dolly Sedang LIVE! 💕",
    liveToastDollyBody: "@naomimouymumu baru saja LIVE di TikTok! Yuk gabung & dukung bareng.",
    liveToastRoomTitle: "✨ Room @TOP-1919 / top 191 Sedang LIVE!",
    liveToastRoomBody: "Panggung utama @top1919s sedang tayang langsung — ketuk untuk menonton!",
    openLiveNow: "Masuk LIVE",
  },
};
