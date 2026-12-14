export type SupportedLang =
  | "en"
  | "th"
  | "zh-CN"
  | "zh-TW"
  | "ja"
  | "ko"
  | "ar"
  | "de"
  | "fr"
  | "es"
  | "it"
  | "ru"
  | "id";

export interface LanguageOption {
  code: SupportedLang;
  nativeName: string;
  englishName: string;
  flag: string;
  locale: string;
  greeting: string;
  dir?: "ltr" | "rtl";
}

export interface Dictionary {
  meta: {
    title: string;
    description: string;
  };
  gate: {
    eyebrow: string;
    heading: string;
    subheading: string;
    recommended: string;
    enterButton: string;
    rememberNote: string;
  };
  nav: {
    home: string;
    about: string;
    alerts: string;
    moments: string;
    schedule: string;
    links: string;
    language: string;
    installApp: string;
    settings: string;
  };
  pwa: {
    eyebrow: string;
    title: string;
    subtitle: string;
    installCardTitle: string;
    installCardDesc: string;
    installButtonNow: string;
    installButtonGuide: string;
    installedBadge: string;
    supportedDevicesNote: string;
    tiktokInAppHint: string;
    guideModalTitle: string;
    guideModalSubtitle: string;
    iosStep1: string;
    iosStep2: string;
    iosStep3: string;
    androidStep1: string;
    androidStep2: string;
    gotItButton: string;
    alertsCardTitle: string;
    alertsCardDesc: string;
    enableAlertsBtn: string;
    alertsEnabledBadge: string;
    alertsBlockedNote: string;
    alertsIosInstallFirst: string;
    toggleDollyTitle: string;
    toggleDollyDesc: string;
    toggleRoomTitle: string;
    toggleRoomDesc: string;
    togglePreLiveTitle: string;
    togglePreLiveDesc: string;
    testDollyBtn: string;
    testRoomBtn: string;
    testSentToast: string;
    calendarBtn: string;
    calendarHint: string;
    liveToastDollyTitle: string;
    liveToastDollyBody: string;
    liveToastRoomTitle: string;
    liveToastRoomBody: string;
    openLiveNow: string;
  };
  hero: {
    officialPortal: string;
    role: string;
    bio: string;
    liveNowBadge: string;
    liveNowRoomBadge: string;
    joinLiveCta: string;
    joinRoomLiveCta: string;
    visitTikTokCta: string;
    exploreMoments: string;
    offlineStatusPrefix: string;
    nextLivePrefix: string;
    nextLiveCountdownLabel: string;
    dailyLiveWindowShort: string;
    hoursShort: string;
    minutesShort: string;
    secondsShort: string;
    activeWindowNote: string;
  };
  clock: {
    thailandTimeLabel: string;
    bangkokZone: string;
    regularScheduleTitle: string;
    dailyLabel: string;
    thailandScheduleLabel: string;
    yourLocalTimeLabel: string;
    sameTimezoneNote: string;
    nextDayHint: string;
    prevDayHint: string;
    countdownTitle: string;
    liveRightNowNote: string;
  };
  links: {
    sectionEyebrow: string;
    sectionTitle: string;
    sectionSubtitle: string;
    personalHubTag: string;
    personalHubTitle: string;
    personalHubDesc: string;
    agencyHubTag: string;
    agencyHubTitle: string;
    agencyHubDesc: string;
    openAction: string;
    badges: {
      liveSpotlight: string;
      official: string;
      dailyUpdates: string;
      agencyRoom: string;
    };
    items: {
      tiktokLive: { title: string; subtitle: string };
      tiktokProfile: { title: string; subtitle: string };
      lemon8: { title: string; subtitle: string };
      fanSupport: { title: string; subtitle: string };
      roomChannel: { title: string; subtitle: string };
      roomLive: { title: string; subtitle: string };
    };
  };
  gallery: {
    eyebrow: string;
    title: string;
    subtitle: string;
    liveSyncDrive: string;
    curatedArchive: string;
    allFilter: string;
    favoritesFilter: string;
    photosCount: string;
    tapToView: string;
    lovedTooltip: string;
    loveTooltip: string;
    emptyFavorites: string;
    lightboxSwipeHint: string;
    closeLabel: string;
    captions: {
      moment1: string;
      moment2: string;
      moment3: string;
      moment4: string;
      moment5: string;
      moment6: string;
    };
  };
  footer: {
    craftedFor: string;
    dailyLiveReminder: string;
    backToTop: string;
  };
}
