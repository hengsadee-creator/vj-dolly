import type { Dictionary, LanguageOption } from "./types";
import type { OnboardingCopy } from "./onboardingDictionaries";

export const EXTRA_LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "zh-TW",
    nativeName: "繁體中文",
    englishName: "Traditional Chinese",
    flag: "🇹🇼",
    locale: "zh-TW",
    greeting: "歡迎來到 VJ Dolly 官方粉絲空間 💕",
  },
  {
    code: "ar",
    nativeName: "العربية",
    englishName: "Arabic",
    flag: "🇸🇦",
    locale: "ar-SA",
    greeting: "مرحباً بك في البوابة الرسمية لـ VJ Dolly 💕",
    dir: "rtl",
  },
  {
    code: "de",
    nativeName: "Deutsch",
    englishName: "German",
    flag: "🇩🇪",
    locale: "de-DE",
    greeting: "Willkommen im offiziellen VJ Dolly Portal 💕",
  },
  {
    code: "fr",
    nativeName: "Français",
    englishName: "French",
    flag: "🇫🇷",
    locale: "fr-FR",
    greeting: "Bienvenue sur le portail officiel de VJ Dolly 💕",
  },
  {
    code: "es",
    nativeName: "Español",
    englishName: "Spanish",
    flag: "🇪🇸",
    locale: "es-ES",
    greeting: "¡Bienvenido al portal oficial de VJ Dolly 💕!",
  },
  {
    code: "it",
    nativeName: "Italiano",
    englishName: "Italian",
    flag: "🇮🇹",
    locale: "it-IT",
    greeting: "Benvenuto nel portale ufficiale di VJ Dolly 💕",
  },
  {
    code: "ru",
    nativeName: "Русский",
    englishName: "Russian",
    flag: "🇷🇺",
    locale: "ru-RU",
    greeting: "Добро пожаловать на официальный портал VJ Dolly 💕",
  },
];

export type ExtraLangCode = "zh-TW" | "ar" | "de" | "fr" | "es" | "it" | "ru";

export function buildExtraDictionaries(
  baseEn: Dictionary,
  baseZhCn: Dictionary
): Record<ExtraLangCode, Dictionary> {
  return {
    "zh-TW": {
      ...baseZhCn,
      meta: {
        title: "VJ Dolly — 官方精彩瞬間與全球粉絲站",
        description:
          "泰國舞蹈主播 VJ Dolly (@naomimouymumu) 官方粉絲網站，隸屬 @TOP-1919 / top 191。",
      },
      gate: {
        ...baseZhCn.gate,
        eyebrow: "官方全球粉絲入口 • 泰國",
        heading: "選擇您的語言",
        subheading: "歡迎來到 VJ Dolly 的官方瞬間。選擇您熟悉的語言即可進入 💕",
        recommended: "為您推薦",
        enterButton: "進入 Dolly 的世界",
        rememberNote: "系統將自動記住您的選擇，隨時可在頂部切換。",
      },
      nav: {
        home: "首頁",
        about: "關於 Dolly",
        alerts: "提醒",
        moments: "精彩瞬間",
        schedule: "直播時間",
        links: "官方連結",
        language: "語言",
        installApp: "安裝應用",
        settings: "設定",
      },
      hero: {
        ...baseZhCn.hero,
        role: "泰國舞蹈主播 🇹🇭",
        bio: "嗨！我是 Dolly 🇹🇭 泰國舞蹈 VJ。熱愛跳舞與歡樂氛圍！快來直播間一起互動應援吧 💕",
        joinLiveCta: "立即進入 Dolly 直播間",
        joinRoomLiveCta: "觀看 @TOP-1919 直播",
        visitTikTokCta: "追蹤 @naomimouymumu",
        exploreMoments: "瀏覽官方瞬間",
      },
      links: {
        ...baseZhCn.links,
        items: {
          ...baseZhCn.links.items,
          fanSupport: {
            title: "儲值 TikTok 金幣 • 應援 Dolly",
            subtitle: "透過官方連結儲值金幣，在直播間為 Dolly 送禮加油 💕",
          },
        },
      },
    },
    ar: {
      ...baseEn,
      meta: {
        title: "VJ Dolly — البوابة الرسمية والمكالمات المباشرة",
        description:
          "البوابة الرسمية للمعجبين ومكالمات الفيديو المباشرة مع VJ Dolly (@naomimouymumu) من تايلاند تحت @TOP-1919.",
      },
      gate: {
        eyebrow: "البوابة الرسمية للمعجبين • تايلاند",
        heading: "اختر لغتك",
        subheading: "مرحباً بك في عالم VJ Dolly. اختر لغتك المفضلة للمتابعة 💕",
        recommended: "موصى به",
        enterButton: "ادخل عالم Dolly",
        rememberNote: "يتم حفظ اختيارك تلقائياً ويمكنك تغييره في أي وقت.",
      },
      nav: {
        home: "الرئيسية",
        about: "عن Dolly",
        alerts: "التنبيهات",
        moments: "اللحظات",
        schedule: "المواعيد",
        links: "الروابط",
        language: "اللغة",
        installApp: "تثبيت التطبيق",
        settings: "الإعدادات",
      },
      hero: {
        ...baseEn.hero,
        officialPortal: "اللحظات الرسمية • البوابة العالمية",
        role: "راقصة VJ تايلاند 🇹🇭",
        bio: "مرحباً! أنا Dolly 🇹🇭 راقصة VJ من تايلاند. أحب الرقص والمرح! انضم إلي واستمتع معنا 💕",
        liveNowBadge: "مباشر الآن • VJ DOLLY",
        liveNowRoomBadge: "مباشر الآن • غرفة @TOP-1919",
        joinLiveCta: "انضم إلى بث Dolly المباشر",
        joinRoomLiveCta: "شاهد بث @TOP-1919",
        exploreMoments: "تصفح اللحظات",
      },
      footer: {
        craftedFor: "البوابة الرسمية العالمية لـ VJ Dolly (@naomimouymumu)",
        dailyLiveReminder: "بث يومي 04:00 - 08:00 صباحاً بتوقيت تايلاند • @TOP-1919",
        backToTop: "العودة للأعلى",
      },
    },
    de: {
      ...baseEn,
      meta: {
        title: "VJ Dolly — Offizielles Fan-Portal & Live-Videoanruf",
        description:
          "Offizielles globales Fan-Portal & 1-zu-1 Live-Videoanrufe mit VJ Dolly (@naomimouymumu) aus Thailand.",
      },
      gate: {
        eyebrow: "OFFIZIELLES FAN-PORTAL • THAILAND",
        heading: "Sprache auswählen",
        subheading: "Willkommen bei VJ Dolly. Wähle deine bevorzugte Sprache 💕",
        recommended: "Empfohlen",
        enterButton: "Dollys Welt betreten",
        rememberNote: "Automatisch gespeichert — jederzeit oben wechselbar.",
      },
      nav: {
        home: "Start",
        about: "Über Dolly",
        alerts: "Alarme",
        moments: "Momente",
        schedule: "Zeitplan",
        links: "Links",
        language: "Sprache",
        installApp: "App installieren",
        settings: "Einstellungen",
      },
      hero: {
        ...baseEn.hero,
        role: "Dance VJ Thailand 🇹🇭",
        bio: "Hi! Ich bin Dolly 🇹🇭 Dance VJ aus Thailand. Ich liebe Tanzen & gute Stimmung! Komm vorbei und feier mit mir 💕",
        joinLiveCta: "Dollys TikTok LIVE beitreten",
        joinRoomLiveCta: "@TOP-1919 LIVE ansehen",
        exploreMoments: "Momente entdecken",
      },
    },
    fr: {
      ...baseEn,
      meta: {
        title: "VJ Dolly — Portail Officiel & Appel Vidéo en Direct",
        description:
          "Portail officiel mondial et appels vidéo 1-à-1 en direct avec VJ Dolly (@naomimouymumu) de Thaïlande.",
      },
      gate: {
        eyebrow: "PORTAIL OFFICIEL • THAÏLANDE",
        heading: "Choisissez votre langue",
        subheading: "Bienvenue dans l'univers de VJ Dolly. Choisissez votre langue 💕",
        recommended: "Recommandé",
        enterButton: "Entrer dans l'univers de Dolly",
        rememberNote: "Enregistré automatiquement — modifiable en haut.",
      },
      nav: {
        home: "Accueil",
        about: "À propos",
        alerts: "Alertes",
        moments: "Moments",
        schedule: "Horaires",
        links: "Liens",
        language: "Langue",
        installApp: "Installer l'app",
        settings: "Paramètres",
      },
      hero: {
        ...baseEn.hero,
        role: "Dance VJ Thaïlande 🇹🇭",
        bio: "Coucou ! Je suis Dolly 🇹🇭 Dance VJ en Thaïlande. J'adore danser et m'amuser ! Viens vibrer avec moi 💕",
        joinLiveCta: "Rejoindre le LIVE de Dolly",
        joinRoomLiveCta: "Voir @TOP-1919 LIVE",
        exploreMoments: "Explorer les moments",
      },
    },
    es: {
      ...baseEn,
      meta: {
        title: "VJ Dolly — Portal Oficial y Videollamadas en Vivo",
        description:
          "Portal oficial global de VJ Dolly (@naomimouymumu), Dance VJ de Tailandia bajo @TOP-1919 / top 191.",
      },
      gate: {
        eyebrow: "PORTAL OFICIAL DE FANS • TAILANDIA",
        heading: "Elige tu idioma",
        subheading: "Bienvenido al portal oficial de VJ Dolly. Elige tu idioma preferido 💕",
        recommended: "Recomendado",
        enterButton: "Entrar al mundo de Dolly",
        rememberNote: "Guardado automáticamente — cámbialo arriba cuando quieras.",
      },
      nav: {
        home: "Inicio",
        about: "Acerca de",
        alerts: "Alertas",
        moments: "Momentos",
        schedule: "Horario",
        links: "Enlaces",
        language: "Idioma",
        installApp: "Instalar App",
        settings: "Ajustes",
      },
      hero: {
        ...baseEn.hero,
        role: "Dance VJ Tailandia 🇹🇭",
        bio: "¡Hola! Soy Dolly 🇹🇭 Dance VJ de Tailandia. ¡Me encanta bailar y divertirme! Ven a apoyarme y disfrutar conmigo 💕",
        joinLiveCta: "Unirse al LIVE de Dolly",
        joinRoomLiveCta: "Ver @TOP-1919 LIVE",
        exploreMoments: "Explorar momentos",
      },
    },
    it: {
      ...baseEn,
      meta: {
        title: "VJ Dolly — Portale Ufficiale e Videochiamate Live",
        description:
          "Portale ufficiale globale e videochiamate live 1-a-1 con VJ Dolly (@naomimouymumu) dalla Thailandia.",
      },
      gate: {
        eyebrow: "PORTALE UFFICIALE • THAILANDIA",
        heading: "Scegli la tua lingua",
        subheading: "Benvenuto nel mondo di VJ Dolly. Scegli la tua lingua 💕",
        recommended: "Consigliata",
        enterButton: "Entra nel mondo di Dolly",
        rememberNote: "Salvata automaticamente — cambiala in qualsiasi momento.",
      },
      nav: {
        home: "Home",
        about: "Chi è",
        alerts: "Avvisi",
        moments: "Momenti",
        schedule: "Orari",
        links: "Link",
        language: "Lingua",
        installApp: "Installa App",
        settings: "Impostazioni",
      },
      hero: {
        ...baseEn.hero,
        role: "Dance VJ Thailandia 🇹🇭",
        bio: "Ciao! Sono Dolly 🇹🇭 Dance VJ dalla Thailandia. Amo ballare e divertirmi! Vieni a divertirti con me 💕",
        joinLiveCta: "Unisciti al LIVE di Dolly",
        joinRoomLiveCta: "Guarda @TOP-1919 LIVE",
        exploreMoments: "Esplora i momenti",
      },
    },
    ru: {
      ...baseEn,
      meta: {
        title: "VJ Dolly — Официальный Портал и Видеозвонки",
        description:
          "Официальный фан-портал и живые видеозвонки 1-на-1 с VJ Dolly (@naomimouymumu) из Таиланда.",
      },
      gate: {
        eyebrow: "ОФИЦИАЛЬНЫЙ ПОРТАЛ • ТАИЛАНД",
        heading: "Выберите язык",
        subheading: "Добро пожаловать на официальный портал VJ Dolly 💕",
        recommended: "Рекомендуем",
        enterButton: "Войти в мир Dolly",
        rememberNote: "Сохраняется автоматически — можно сменить в любое время.",
      },
      nav: {
        home: "Главная",
        about: "О Dolly",
        alerts: "Уведомления",
        moments: "Моменты",
        schedule: "Расписание",
        links: "Ссылки",
        language: "Язык",
        installApp: "Установить",
        settings: "Настройки",
      },
      hero: {
        ...baseEn.hero,
        role: "Dance VJ Таиланд 🇹🇭",
        bio: "Привет! Я Dolly 🇹🇭 Dance VJ из Таиланда. Обожаю танцевать и веселиться! Заходи на стрим и заряжайся со мной 💕",
        joinLiveCta: "Войти в TikTok LIVE Dolly",
        joinRoomLiveCta: "Смотреть @TOP-1919 LIVE",
        exploreMoments: "Смотреть моменты",
      },
    },
  };
}

export function buildExtraOnboardingCopy(
  baseEn: OnboardingCopy,
  baseZhCn: OnboardingCopy
): Record<ExtraLangCode, OnboardingCopy> {
  return {
    "zh-TW": {
      ...baseZhCn,
      step1Label: "選擇語言",
      step3Label: "應用與提醒",
      settingsTitle: "語言與通知設定",
      bgPushTitle: "手機背景開播推播",
      bgPushEnableBtn: "開啟背景開播提醒",
      installStepTitle: "將應用安裝到手機桌面",
    },
    ar: {
      ...baseEn,
      step1Label: "اللغة",
      step3Label: "التطبيق والتنبيهات",
      settingsTitle: "إعدادات التطبيق واللغة",
      bgPushTitle: "إشعارات البث المباشر",
      bgPushEnableBtn: "تفعيل إشعارات البث المباشر",
      installStepTitle: "تثبيت التطبيق على هاتفك",
    },
    de: {
      ...baseEn,
      step1Label: "Sprache",
      step3Label: "App & Alarme",
      settingsTitle: "App- & Spracheinstellungen",
      bgPushTitle: "LIVE-Push-Benachrichtigungen",
      bgPushEnableBtn: "LIVE-Alarme aktivieren",
      installStepTitle: "Web-App auf dem Handy installieren",
    },
    fr: {
      ...baseEn,
      step1Label: "Langue",
      step3Label: "App & Alertes",
      settingsTitle: "Paramètres de l'application",
      bgPushTitle: "Notifications LIVE",
      bgPushEnableBtn: "Activer les alertes LIVE",
      installStepTitle: "Installer l'application sur mobile",
    },
    es: {
      ...baseEn,
      step1Label: "Idioma",
      step3Label: "App y Alertas",
      settingsTitle: "Ajustes de la App",
      bgPushTitle: "Notificaciones LIVE",
      bgPushEnableBtn: "Activar alertas LIVE",
      installStepTitle: "Instalar App en tu teléfono",
    },
    it: {
      ...baseEn,
      step1Label: "Lingua",
      step3Label: "App e Avvisi",
      settingsTitle: "Impostazioni App",
      bgPushTitle: "Notifiche LIVE",
      bgPushEnableBtn: "Attiva avvisi LIVE",
      installStepTitle: "Installa l'App sul telefono",
    },
    ru: {
      ...baseEn,
      step1Label: "Язык",
      step3Label: "Приложение",
      settingsTitle: "Настройки приложения",
      bgPushTitle: "Push-уведомления о LIVE",
      bgPushEnableBtn: "Включить уведомления LIVE",
      installStepTitle: "Установить приложение на телефон",
    },
  };
}
