import type { SupportedLang } from "./types";

export interface InAppBrowserCopy {
  badge: string;
  headline: string;
  subheadline: string;
  pointerTopRight: string;
  pointerBottomRight: string;
  step1TopRight: string;
  step1BottomRight: string;
  step2OpenBrowser: string;
  openInChromeBtn: string;
  copyLinkBtn: string;
  copiedConfirm: string;
  pasteHint: string;
  backBtn: string;
  bannerText: string;
  bannerCta: string;
  // Pre-Call Media Permission & Compatibility Check
  permChecking: string;
  permUnsupportedTitle: string;
  permUnsupportedDesc: string;
  permDeniedTitle: string;
  permDeniedDesc: string;
  permStep1: string;
  permStep2: string;
  permStep3: string;
  permRetryBtn: string;
  permReloadBtn: string;
}

const EN: InAppBrowserCopy = {
  badge: "External Browser Required",
  headline: "Open in Safari / Chrome to Video Call",
  subheadline:
    "In-app browsers block your camera, microphone, and live subtitle translation. Open this page in Safari or Chrome for a smooth 1-on-1 call.",
  pointerTopRight: "Tap ••• here",
  pointerBottomRight: "Tap Safari / Browser icon here",
  step1TopRight: "Tap the ••• menu button in the top-right corner",
  step1BottomRight: "Tap the Safari / Compass or ••• icon in the bottom-right corner",
  step2OpenBrowser: "Choose \"Open in Browser\" or \"Open in Safari / Chrome\"",
  openInChromeBtn: "Open in Chrome Now",
  copyLinkBtn: "Copy Link",
  copiedConfirm: "Link Copied! Paste in Safari or Chrome",
  pasteHint: "Or copy the link below and paste it in Safari / Chrome:",
  backBtn: "Back to Portal",
  bannerText: "You're in an in-app browser — open in Safari/Chrome for Video Call",
  bannerCta: "How to Open",
  permChecking: "Checking camera & microphone...",
  permUnsupportedTitle: "Browser Camera Not Supported",
  permUnsupportedDesc:
    "This browser does not allow live video calls. Please open this link in Safari (iPhone) or Google Chrome (Android).",
  permDeniedTitle: "Camera & Microphone Access Blocked",
  permDeniedDesc:
    "You previously blocked camera or mic access. Follow these quick steps to allow it so VJ Dolly can see and hear you:",
  permStep1: "Tap the lock 🔒 or settings (aA / ⋮) icon in your browser address bar",
  permStep2: "Open Site Settings / Permissions and turn ON Camera & Microphone",
  permStep3: "Tap Try Again or reload this page to connect immediately",
  permRetryBtn: "Try Again",
  permReloadBtn: "Reload Page",
};

const TH: InAppBrowserCopy = {
  badge: "กรุณาเปิดผ่าน Safari / Chrome",
  headline: "เปิดใน Safari หรือ Chrome เพื่อวิดีโอคอล",
  subheadline:
    "เบราว์เซอร์ในแอป (TikTok / IG / LINE) บล็อกกล้อง ไมโครโฟน และระบบแปลภาษาสด กรุณาเปิดลิงก์นี้ใน Safari หรือ Chrome เพื่อวิดีโอคอลแบบคมชัด 2 ทาง",
  pointerTopRight: "แตะปุ่ม ••• ตรงนี้",
  pointerBottomRight: "แตะไอคอน Safari / เบราว์เซอร์ตรงนี้",
  step1TopRight: "แตะปุ่มเมนู ••• ที่มุมขวาบนของหน้าจอ",
  step1BottomRight: "แตะไอคอนเข็มทิศ (Safari) หรือปุ่ม ••• ที่มุมขวาล่าง",
  step2OpenBrowser: "เลือก \"เปิดในเบราว์เซอร์\" (Open in Browser / Safari / Chrome)",
  openInChromeBtn: "เปิดใน Chrome ทันที",
  copyLinkBtn: "คัดลอกลิงก์",
  copiedConfirm: "คัดลอกลิงก์แล้ว! นำไปวางใน Safari หรือ Chrome ได้เลย",
  pasteHint: "หรือคัดลอกลิงก์ด้านล่างแล้วนำไปวางในแอป Safari / Chrome:",
  backBtn: "กลับหน้าหลัก",
  bannerText: "กำลังเปิดผ่านเบราว์เซอร์ในแอป — เปิดใน Safari/Chrome เพื่อวิดีโอคอล",
  bannerCta: "วิธีเปิด",
  permChecking: "กำลังตรวจสอบกล้องและไมโครโฟน...",
  permUnsupportedTitle: "เบราว์เซอร์นี้ไม่รองรับวิดีโอคอล",
  permUnsupportedDesc:
    "เบราว์เซอร์นี้ไม่สามารถเปิดกล้อง/ไมค์ได้ กรุณาคัดลอกลิงก์ไปเปิดใน Safari (iPhone) หรือ Google Chrome (Android)",
  permDeniedTitle: "กล้องหรือไมโครโฟนถูกปิดกั้นไว้",
  permDeniedDesc:
    "คุณเคยกดไม่อนุญาตกล้องหรือไมค์ไว้ก่อนหน้านี้ ทำตาม 3 ขั้นตอนสั้นๆ ด้านล่างเพื่อเปิดสิทธิ์ได้เลย:",
  permStep1: "แตะไอคอนรูปแม่กุญแจ 🔒 หรือการตั้งค่า (aA / ⋮) ที่แถบที่อยู่เว็บด้านบน/ล่าง",
  permStep2: "เข้าเมนู สิทธิ์ของเว็บไซต์ (Permissions) แล้วเปิดอนุญาต กล้อง และ ไมโครโฟน",
  permStep3: "กดปุ่ม ลองอีกครั้ง หรือรีเฟรชหน้าเว็บเพื่อเริ่มวิดีโอคอลทันที",
  permRetryBtn: "ลองอีกครั้ง",
  permReloadBtn: "รีเฟรชหน้าเว็บ",
};

const ZH_CN: InAppBrowserCopy = {
  badge: "需要外部浏览器",
  headline: "请在 Safari / Chrome 中打开以进行视频通话",
  subheadline:
    "应用内浏览器会阻止摄像头、麦克风和实时字幕翻译。请在 Safari 或 Chrome 中打开此链接。",
  pointerTopRight: "点击右上角 •••",
  pointerBottomRight: "点击右下角 Safari 图标",
  step1TopRight: "点击屏幕右上角的 ••• 菜单按钮",
  step1BottomRight: "点击右下角的 Safari / 浏览器图标",
  step2OpenBrowser: "选择「在浏览器中打开」或「在 Safari / Chrome 中打开」",
  openInChromeBtn: "立即在 Chrome 中打开",
  copyLinkBtn: "复制链接",
  copiedConfirm: "链接已复制！请粘贴到 Safari 或 Chrome",
  pasteHint: "或复制下方链接并粘贴到 Safari / Chrome：",
  backBtn: "返回首页",
  bannerText: "当前在应用内浏览器中 — 请用 Safari/Chrome 打开视频通话",
  bannerCta: "打开方法",
  permChecking: "正在检测摄像头和麦克风...",
  permUnsupportedTitle: "当前浏览器不支持视频通话",
  permUnsupportedDesc: "请使用 Safari (iPhone) 或 Chrome (Android) 打开此页面。",
  permDeniedTitle: "摄像头和麦克风权限被阻止",
  permDeniedDesc: "您之前拒绝了权限，请按以下步骤重新允许：",
  permStep1: "点击地址栏上的锁图标 🔒 或设置图标 (aA / ⋮)",
  permStep2: "打开网站权限，允许访问「摄像头」和「麦克风」",
  permStep3: "点击「重试」或刷新页面即可立即连线",
  permRetryBtn: "重试",
  permReloadBtn: "刷新页面",
};

const ZH_TW: InAppBrowserCopy = {
  badge: "需要外部瀏覽器",
  headline: "請在 Safari / Chrome 中開啟以進行視訊通話",
  subheadline:
    "應用程式內建瀏覽器會封鎖鏡頭、麥克風與即時字幕翻譯。請在 Safari 或 Chrome 中開啟此頁面。",
  pointerTopRight: "點擊右上角 •••",
  pointerBottomRight: "點擊右下角 Safari 圖示",
  step1TopRight: "點擊畫面右上角的 ••• 選單按鈕",
  step1BottomRight: "點擊右下角的 Safari / 瀏覽器圖示",
  step2OpenBrowser: "選擇「在瀏覽器中開啟」或「在 Safari / Chrome 中開啟」",
  openInChromeBtn: "立即在 Chrome 中開啟",
  copyLinkBtn: "複製連結",
  copiedConfirm: "連結已複製！請貼到 Safari 或 Chrome",
  pasteHint: "或複製下方連結並貼到 Safari / Chrome：",
  backBtn: "返回首頁",
  bannerText: "目前在應用程式內建瀏覽器中 — 請用 Safari/Chrome 開啟視訊通話",
  bannerCta: "開啟方式",
  permChecking: "正在檢查鏡頭與麥克風...",
  permUnsupportedTitle: "此瀏覽器不支援視訊通話",
  permUnsupportedDesc: "請使用 Safari (iPhone) 或 Chrome (Android) 開啟此連結。",
  permDeniedTitle: "鏡頭與麥克風權限已封鎖",
  permDeniedDesc: "您先前已封鎖權限，請依照以下步驟重新開啟：",
  permStep1: "點擊網址列上的鎖頭 🔒 或設定圖示 (aA / ⋮)",
  permStep2: "開啟網站權限，允許存取「鏡頭」與「麥克風」",
  permStep3: "點擊「再試一次」或重新整理頁面即可連線",
  permRetryBtn: "再試一次",
  permReloadBtn: "重新整理",
};

const JA: InAppBrowserCopy = {
  badge: "外部ブラウザが必要です",
  headline: "Safari / Chrome で開いてビデオ通話",
  subheadline:
    "アプリ内ブラウザではカメラ・マイク・リアルタイム翻訳字幕がブロックされます。Safari または Chrome で開いてください。",
  pointerTopRight: "右上の ••• をタップ",
  pointerBottomRight: "右下の Safari アイコンをタップ",
  step1TopRight: "画面右上の ••• メニューをタップ",
  step1BottomRight: "画面右下の Safari / ブラウザアイコンをタップ",
  step2OpenBrowser: "「ブラウザで開く」または「Safari / Chrome で開く」を選択",
  openInChromeBtn: "Chrome で今すぐ開く",
  copyLinkBtn: "リンクをコピー",
  copiedConfirm: "コピーしました！Safari または Chrome に貼り付けてください",
  pasteHint: "または下のリンクをコピーして Safari / Chrome に貼り付け：",
  backBtn: "ホームへ戻る",
  bannerText: "アプリ内ブラウザです — ビデオ通話には Safari / Chrome をご利用ください",
  bannerCta: "開き方",
  permChecking: "カメラとマイクを確認中...",
  permUnsupportedTitle: "このブラウザはビデオ通話非対応です",
  permUnsupportedDesc: "iPhone は Safari、Android は Chrome でこのリンクを開いてください。",
  permDeniedTitle: "カメラとマイクのアクセスが拒否されています",
  permDeniedDesc: "以前ブロックされた権限を許可して通話を開始してください：",
  permStep1: "アドレスバーの鍵アイコン 🔒 または設定 (aA / ⋮) をタップ",
  permStep2: "サイト設定で「カメラ」と「マイク」を許可に変更",
  permStep3: "「再試行」またはページを再読み込みして接続",
  permRetryBtn: "再試行",
  permReloadBtn: "ページを再読み込み",
};

const KO: InAppBrowserCopy = {
  badge: "외부 브라우저 필요",
  headline: "영상 통화를 위해 Safari / Chrome에서 열기",
  subheadline:
    "인앱 브라우저에서는 카메라, 마이크 및 실시간 번역 자막이 차단됩니다. Safari 또는 Chrome에서 열어주세요.",
  pointerTopRight: "오른쪽 위 ••• 탭",
  pointerBottomRight: "오른쪽 아래 Safari 아이콘 탭",
  step1TopRight: "화면 오른쪽 상단의 ••• 메뉴 버튼을 탭하세요",
  step1BottomRight: "화면 오른쪽 하단의 Safari / 브라우저 아이콘을 탭하세요",
  step2OpenBrowser: "「브라우저에서 열기」 또는 「Safari / Chrome에서 열기」 선택",
  openInChromeBtn: "Chrome에서 바로 열기",
  copyLinkBtn: "링크 복사",
  copiedConfirm: "링크 복사 완료! Safari 또는 Chrome에 붙여넣으세요",
  pasteHint: "또는 아래 링크를 복사해 Safari / Chrome에 붙여넣으세요:",
  backBtn: "홈으로 돌아가기",
  bannerText: "인앱 브라우저입니다 — 영상 통화를 위해 Safari/Chrome에서 열어주세요",
  bannerCta: "열기 방법",
  permChecking: "카메라 및 마이크 확인 중...",
  permUnsupportedTitle: "브라우저에서 영상 통화 미지원",
  permUnsupportedDesc: "iPhone은 Safari, Android는 Chrome에서 링크를 열어주세요.",
  permDeniedTitle: "카메라 및 마이크 권한이 차단됨",
  permDeniedDesc: "이전에 차단된 카메라/마이크 권한을 아래 방법으로 허용해 주세요:",
  permStep1: "주소창의 자물쇠 🔒 또는 설정 (aA / ⋮) 아이콘을 탭하세요",
  permStep2: "사이트 권한에서 카메라 및 마이크를 허용으로 변경하세요",
  permStep3: "「다시 시도」 또는 새로고침을 누르면 바로 연결됩니다",
  permRetryBtn: "다시 시도",
  permReloadBtn: "새로고침",
};

const AR: InAppBrowserCopy = {
  badge: "مطلوب متصفح خارجي",
  headline: "افتح في Safari أو Chrome لإجراء مكالمة فيديو",
  subheadline:
    "تمنع المتصفحات داخل التطبيقات الكاميرا والميكروفون والترجمة الفورية. افتح الرابط في Safari أو Chrome للاتصال بسلاسة.",
  pointerTopRight: "اضغط على ••• هنا",
  pointerBottomRight: "اضغط على أيقونة Safari هنا",
  step1TopRight: "اضغط على زر القائمة ••• في الزاوية العلوية",
  step1BottomRight: "اضغط على أيقونة Safari / المتصفح في الزاوية السفلية",
  step2OpenBrowser: "اختر \"الفتح في المتصفح\" أو \"Open in Safari / Chrome\"",
  openInChromeBtn: "افتح في Chrome الآن",
  copyLinkBtn: "نسخ الرابط",
  copiedConfirm: "تم نسخ الرابط! الصقه في Safari أو Chrome",
  pasteHint: "أو انسخ الرابط أدناه والصقه في Safari / Chrome:",
  backBtn: "العودة للرئيسية",
  bannerText: "أنت في متصفح داخلي — افتح في Safari/Chrome لمكالمة الفيديو",
  bannerCta: "طريقة الفتح",
  permChecking: "جارٍ فحص الكاميرا والميكروفون...",
  permUnsupportedTitle: "المتصفح لا يدعم مكالمة الفيديو",
  permUnsupportedDesc: "يرجى فتح هذا الرابط في Safari (آيفون) أو Chrome (أندرويد).",
  permDeniedTitle: "تم حظر إذن الكاميرا والميكروفون",
  permDeniedDesc: "لقد رفضت الإذن سابقاً. اتبع هذه الخطوات السريعة للسماح به:",
  permStep1: "اضغط على أيقونة القفل 🔒 أو الإعدادات (aA / ⋮) في شريط العنوان",
  permStep2: "افتح أذونات الموقع وفعّل الكاميرا والميكروفون",
  permStep3: "اضغط على «إعادة المحاولة» أو أعد تحميل الصفحة للاتصال فوراً",
  permRetryBtn: "إعادة المحاولة",
  permReloadBtn: "إعادة التحميل",
};

const DE: InAppBrowserCopy = {
  badge: "Externer Browser erforderlich",
  headline: "In Safari / Chrome öffnen für Videoanruf",
  subheadline:
    "In-App-Browser blockieren Kamera, Mikrofon und Live-Übersetzung. Öffne diesen Link in Safari oder Chrome.",
  pointerTopRight: "Hier auf ••• tippen",
  pointerBottomRight: "Hier auf Safari-Symbol tippen",
  step1TopRight: "Tippe oben rechts auf das Menü •••",
  step1BottomRight: "Tippe unten rechts auf das Safari- / Browser-Symbol",
  step2OpenBrowser: "Wähle „Im Browser öffnen“ oder „In Safari / Chrome öffnen“",
  openInChromeBtn: "Jetzt in Chrome öffnen",
  copyLinkBtn: "Link kopieren",
  copiedConfirm: "Link kopiert! In Safari oder Chrome einfügen",
  pasteHint: "Oder kopiere den Link und füge ihn in Safari / Chrome ein:",
  backBtn: "Zurück",
  bannerText: "In-App-Browser erkannt — für Videoanruf in Safari/Chrome öffnen",
  bannerCta: "Anleitung",
  permChecking: "Kamera & Mikrofon werden geprüft...",
  permUnsupportedTitle: "Browser unterstützt keinen Videoanruf",
  permUnsupportedDesc: "Bitte öffne diesen Link in Safari (iPhone) oder Chrome (Android).",
  permDeniedTitle: "Kamera & Mikrofon blockiert",
  permDeniedDesc: "Der Zugriff wurde zuvor blockiert. So erlaubst du ihn wieder:",
  permStep1: "Tippe in der Adressleiste auf das Schloss 🔒 oder (aA / ⋮)",
  permStep2: "Aktiviere Kamera & Mikrofon in den Website-Berechtigungen",
  permStep3: "Tippe auf „Erneut versuchen“ oder lade die Seite neu",
  permRetryBtn: "Erneut versuchen",
  permReloadBtn: "Seite neu laden",
};

const FR: InAppBrowserCopy = {
  badge: "Navigateur externe requis",
  headline: "Ouvrir dans Safari / Chrome pour l'appel vidéo",
  subheadline:
    "Les navigateurs intégrés bloquent la caméra, le micro et la traduction en direct. Ouvrez cette page dans Safari ou Chrome.",
  pointerTopRight: "Appuyez sur ••• ici",
  pointerBottomRight: "Appuyez sur Safari ici",
  step1TopRight: "Appuyez sur le menu ••• en haut à droite",
  step1BottomRight: "Appuyez sur l'icône Safari / Navigateur en bas à droite",
  step2OpenBrowser: "Choisissez « Ouvrir dans le navigateur » ou « Safari / Chrome »",
  openInChromeBtn: "Ouvrir dans Chrome",
  copyLinkBtn: "Copier le lien",
  copiedConfirm: "Lien copié ! Collez-le dans Safari ou Chrome",
  pasteHint: "Ou copiez le lien ci-dessous et collez-le dans Safari / Chrome :",
  backBtn: "Retour",
  bannerText: "Navigateur intégré détecté — ouvrez dans Safari/Chrome pour appeler",
  bannerCta: "Comment ouvrir",
  permChecking: "Vérification de la caméra et du micro...",
  permUnsupportedTitle: "Caméra non prise en charge",
  permUnsupportedDesc: "Ouvrez ce lien dans Safari (iPhone) ou Google Chrome (Android).",
  permDeniedTitle: "Accès caméra et micro bloqué",
  permDeniedDesc: "Vous avez précédemment bloqué l'accès. Suivez ces étapes :",
  permStep1: "Appuyez sur le cadenas 🔒 ou (aA / ⋮) dans la barre d'adresse",
  permStep2: "Autorisez la Caméra et le Microphone dans les paramètres du site",
  permStep3: "Appuyez sur « Réessayer » ou rechargez la page",
  permRetryBtn: "Réessayer",
  permReloadBtn: "Recharger",
};

const ES: InAppBrowserCopy = {
  badge: "Navegador externo requerido",
  headline: "Abre en Safari / Chrome para la videollamada",
  subheadline:
    "Los navegadores integrados bloquean la cámara, el micrófono y la traducción en vivo. Abre este enlace en Safari o Chrome.",
  pointerTopRight: "Toca ••• aquí",
  pointerBottomRight: "Toca el ícono de Safari aquí",
  step1TopRight: "Toca el botón de menú ••• en la esquina superior derecha",
  step1BottomRight: "Toca el ícono de Safari / Navegador en la esquina inferior derecha",
  step2OpenBrowser: "Elige \"Abrir en el navegador\" o \"Abrir en Safari / Chrome\"",
  openInChromeBtn: "Abrir en Chrome ahora",
  copyLinkBtn: "Copiar enlace",
  copiedConfirm: "¡Enlace copiado! Pégalo en Safari o Chrome",
  pasteHint: "O copia el enlace abajo y pégalo en Safari / Chrome:",
  backBtn: "Volver",
  bannerText: "Estás en un navegador interno — abre en Safari/Chrome para videollamada",
  bannerCta: "Cómo abrir",
  permChecking: "Comprobando cámara y micrófono...",
  permUnsupportedTitle: "Navegador no compatible con video",
  permUnsupportedDesc: "Abre este enlace en Safari (iPhone) o Google Chrome (Android).",
  permDeniedTitle: "Cámara y micrófono bloqueados",
  permDeniedDesc: "Bloqueaste el acceso antes. Sigue estos pasos rápidos para permitirlo:",
  permStep1: "Toca el candado 🔒 o ajustes (aA / ⋮) en la barra de direcciones",
  permStep2: "Activa Cámara y Micrófono en Permisos del sitio",
  permStep3: "Toca «Reintentar» o recarga la página para conectar",
  permRetryBtn: "Reintentar",
  permReloadBtn: "Recargar página",
};

const IT: InAppBrowserCopy = {
  badge: "Browser esterno richiesto",
  headline: "Apri in Safari / Chrome per la videochiamata",
  subheadline:
    "I browser integrati bloccano fotocamera, microfono e traduzione live. Apri questa pagina in Safari o Chrome.",
  pointerTopRight: "Tocca ••• qui",
  pointerBottomRight: "Tocca Safari qui",
  step1TopRight: "Tocca il menu ••• in alto a destra",
  step1BottomRight: "Tocca l'icona Safari / Browser in basso a destra",
  step2OpenBrowser: "Seleziona «Apri nel browser» o «Apri in Safari / Chrome»",
  openInChromeBtn: "Apri subito in Chrome",
  copyLinkBtn: "Copia link",
  copiedConfirm: "Link copiato! Incollalo in Safari o Chrome",
  pasteHint: "Oppure copia il link qui sotto e incollalo in Safari / Chrome:",
  backBtn: "Indietro",
  bannerText: "Browser in-app rilevato — apri in Safari/Chrome per videochiamare",
  bannerCta: "Come aprire",
  permChecking: "Verifica fotocamera e microfono...",
  permUnsupportedTitle: "Videochiamata non supportata qui",
  permUnsupportedDesc: "Apri questo link in Safari (iPhone) o Google Chrome (Android).",
  permDeniedTitle: "Fotocamera e microfono bloccati",
  permDeniedDesc: "Hai bloccato i permessi in precedenza. Ecco come riattivarli:",
  permStep1: "Tocca il lucchetto 🔒 o le impostazioni (aA / ⋮) nella barra indirizzi",
  permStep2: "Consenti Fotocamera e Microfono nelle impostazioni del sito",
  permStep3: "Tocca «Riprova» o ricarica la pagina per connetterti",
  permRetryBtn: "Riprova",
  permReloadBtn: "Ricarica pagina",
};

const RU: InAppBrowserCopy = {
  badge: "Нужен внешний браузер",
  headline: "Откройте в Safari / Chrome для видеозвонка",
  subheadline:
    "Встроенные браузеры блокируют камеру, микрофон и живой перевод субтитров. Откройте ссылку в Safari или Chrome.",
  pointerTopRight: "Нажмите ••• здесь",
  pointerBottomRight: "Нажмите значок Safari здесь",
  step1TopRight: "Нажмите кнопку меню ••• в правом верхнем углу",
  step1BottomRight: "Нажмите значок Safari / браузера в правом нижнем углу",
  step2OpenBrowser: "Выберите «Открыть в браузере» или «Открыть в Safari / Chrome»",
  openInChromeBtn: "Открыть в Chrome",
  copyLinkBtn: "Копировать ссылку",
  copiedConfirm: "Ссылка скопирована! Вставьте её в Safari или Chrome",
  pasteHint: "Или скопируйте ссылку и вставьте её в Safari / Chrome:",
  backBtn: "Назад",
  bannerText: "Встроенный браузер — откройте в Safari/Chrome для видеозвонка",
  bannerCta: "Как открыть",
  permChecking: "Проверка камеры и микрофона...",
  permUnsupportedTitle: "Браузер не поддерживает видеозвонки",
  permUnsupportedDesc: "Откройте эту ссылку в Safari (iPhone) или Chrome (Android).",
  permDeniedTitle: "Доступ к камере и микрофону запрещён",
  permDeniedDesc: "Вы ранее запретили доступ. Разрешите его за 3 шага:",
  permStep1: "Нажмите на значок замка 🔒 или настроек (aA / ⋮) в адресной строке",
  permStep2: "Включите доступ к Камере и Микрофону в разрешениях сайта",
  permStep3: "Нажмите «Повторить» или обновите страницу",
  permRetryBtn: "Повторить",
  permReloadBtn: "Обновить страницу",
};

const ID: InAppBrowserCopy = {
  badge: "Perlu Browser Eksternal",
  headline: "Buka di Safari / Chrome untuk Video Call",
  subheadline:
    "Browser di dalam aplikasi memblokir kamera, mikrofon, dan terjemahan live. Buka halaman ini di Safari atau Chrome.",
  pointerTopRight: "Ketuk ••• di sini",
  pointerBottomRight: "Ketuk ikon Safari di sini",
  step1TopRight: "Ketuk tombol menu ••• di pojok kanan atas",
  step1BottomRight: "Ketuk ikon Safari / Browser di pojok kanan bawah",
  step2OpenBrowser: "Pilih \"Buka di Browser\" atau \"Buka di Safari / Chrome\"",
  openInChromeBtn: "Buka di Chrome Sekarang",
  copyLinkBtn: "Salin Tautan",
  copiedConfirm: "Tautan Disalin! Tempel di Safari atau Chrome",
  pasteHint: "Atau salin tautan di bawah lalu tempel di Safari / Chrome:",
  backBtn: "Kembali",
  bannerText: "Anda di browser dalam aplikasi — buka di Safari/Chrome untuk Video Call",
  bannerCta: "Cara Buka",
  permChecking: "Memeriksa kamera & mikrofon...",
  permUnsupportedTitle: "Browser Tidak Mendukung Video Call",
  permUnsupportedDesc: "Silakan buka tautan ini di Safari (iPhone) atau Chrome (Android).",
  permDeniedTitle: "Akses Kamera & Mikrofon Diblokir",
  permDeniedDesc: "Anda sebelumnya menolak izin. Ikuti langkah cepat ini untuk mengizinkan:",
  permStep1: "Ketuk ikon gembok 🔒 atau setelan (aA / ⋮) di bilah alamat",
  permStep2: "Buka Izin Situs lalu aktifkan Kamera & Mikrofon",
  permStep3: "Ketuk \"Coba Lagi\" atau muat ulang halaman untuk terhubung",
  permRetryBtn: "Coba Lagi",
  permReloadBtn: "Muat Ulang",
};

const COPY_MAP: Record<SupportedLang, InAppBrowserCopy> = {
  en: EN,
  th: TH,
  "zh-CN": ZH_CN,
  "zh-TW": ZH_TW,
  ja: JA,
  ko: KO,
  ar: AR,
  de: DE,
  fr: FR,
  es: ES,
  it: IT,
  ru: RU,
  id: ID,
};

export function getInAppBrowserCopy(lang: SupportedLang): InAppBrowserCopy {
  return COPY_MAP[lang] ?? EN;
}
