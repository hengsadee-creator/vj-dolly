"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CalendarPlus,
  Check,
  CheckCircle2,
  Download,
  Globe,
  LogOut,
  Mail,
  Settings2,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { useAuth } from "@/context/AuthContext";
import { DICTIONARIES, LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import { useLanguage } from "@/i18n/LanguageContext";
import { ONBOARDING_COPY } from "@/i18n/onboardingDictionaries";
import type { SupportedLang } from "@/i18n/types";
import {
  DEFAULT_ALERT_PREFS,
  downloadDailyLiveCalendarIcs,
  isNotificationSupported,
  subscribeToBackgroundWebPush,
  type BeforeInstallPromptEvent,
  type DevicePlatform,
} from "@/lib/pwa";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface FirstVisitGateProps {
  externalOpen?: boolean;
  initialStep?: 1 | 2 | 3;
  onCloseExternal?: () => void;
  platform: DevicePlatform;
  isStandalone: boolean;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onTriggerNativeInstall: () => Promise<boolean>;
}

export function FirstVisitGate({
  externalOpen = false,
  initialStep = 1,
  onCloseExternal,
  platform,
  isStandalone,
  deferredPrompt,
  onTriggerNativeInstall,
}: FirstVisitGateProps) {
  const {
    lang,
    recommendedLang,
    showFirstVisitGate,
    isHydrated: langHydrated,
    setLanguage,
    completeFirstVisitGate,
  } = useLanguage();
  const {
    user,
    isHydrated: authHydrated,
    onboardingCompleted,
    continueAsGuest,
    signOut,
    markOnboardingComplete,
  } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [pickedLang, setPickedLang] = useState<SupportedLang | null>(null);
  const [pushState, setPushState] = useState<
    "idle" | "loading" | "subscribed" | "local_only" | "denied"
  >("idle");
  const [showInlineGuide, setShowInlineGuide] = useState(false);

  const isFirstVisitOpen =
    langHydrated &&
    authHydrated &&
    (showFirstVisitGate || !onboardingCompleted);
  const isVisible = externalOpen || isFirstVisitOpen;

  const selectedLang = pickedLang ?? (externalOpen ? lang : recommendedLang);
  const previewDict = DICTIONARIES[selectedLang];
  const previewOnboarding = ONBOARDING_COPY[selectedLang];
  const selectedMeta =
    LANGUAGE_OPTIONS.find((l) => l.code === selectedLang) ??
    LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (!isVisible) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isVisible]);

  const finishWizard = () => {
    completeFirstVisitGate(selectedLang);
    if (!user) {
      continueAsGuest();
    }
    markOnboardingComplete();
    onCloseExternal?.();
  };

  const handleEnableBackgroundPush = async () => {
    setPushState("loading");
    const res = await subscribeToBackgroundWebPush({
      lang: selectedLang,
      prefs: DEFAULT_ALERT_PREFS,
      userEmail: user?.email,
      userName: user?.name,
    });
    if (res.permission !== "granted") {
      setPushState("denied");
      return;
    }
    setPushState(res.subscribedToServer ? "subscribed" : "local_only");
  };

  const handleInstallAction = async () => {
    if (deferredPrompt) {
      const ok = await onTriggerNativeInstall();
      if (ok) return;
    }
    setShowInlineGuide((prev) => !prev);
  };

  const steps = [
    { num: 1 as const, label: previewOnboarding.step1Label, icon: Globe },
    { num: 2 as const, label: previewOnboarding.step2Label, icon: Mail },
    { num: 3 as const, label: previewOnboarding.step3Label, icon: BellRing },
  ];

  const notifGranted =
    pushState === "subscribed" ||
    pushState === "local_only" ||
    (isNotificationSupported() && Notification.permission === "granted");

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          id="first-visit-language-gate"
          role="dialog"
          aria-modal="true"
          aria-labelledby="language-gate-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.28 } }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-3 py-5 sm:px-4"
          style={{
            background:
              "radial-gradient(circle at 50% 12%, rgba(255, 46, 136, 0.24) 0%, rgba(9, 9, 13, 0.93) 56%, rgba(9, 9, 13, 0.98) 100%)",
            backdropFilter: "blur(26px)",
            WebkitBackdropFilter: "blur(26px)",
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="glass-dolly relative my-auto w-full max-w-xl rounded-[32px] p-5 sm:p-7"
          >
            {/* Close button when reopened as Settings */}
            {externalOpen && (
              <button
                id="settings-modal-close-btn"
                type="button"
                aria-label="Close settings"
                onClick={onCloseExternal}
                className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#16121e]/80 text-[#fff5f9] hover:border-[#ff4d94]"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Header Avatar + Stepper */}
            <div className="flex flex-col items-center text-center">
              <div className="relative mb-3">
                <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-[#ff4d94] via-[#ffb6d9] to-[#ff2e88] opacity-75 blur-[3px]" />
                <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-[#ffd6e9]/50 bg-[#121016]">
                  <Image
                    src={PROFILE_CONFIG.heroAssets.avatar}
                    alt={PROFILE_CONFIG.stageName}
                    fill
                    sizes="64px"
                    className="object-cover object-top"
                    priority
                  />
                </div>
                <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#ffb6d9]/40 bg-[#18141e] text-[11px] shadow-lg">
                  {externalOpen ? (
                    <Settings2 className="h-3 w-3 text-[#ff4d94]" />
                  ) : (
                    "🇹🇭"
                  )}
                </span>
              </div>

              <p className="text-[10px] font-semibold tracking-[0.26em] text-[#ffb6d9]/85 uppercase">
                {externalOpen
                  ? previewOnboarding.settingsTitle
                  : previewDict.gate.eyebrow}
              </p>

              {/* 3-Step Interactive Pill Stepper */}
              <div className="mt-3.5 grid w-full grid-cols-3 gap-1.5 rounded-2xl border border-[#ffb6d9]/14 bg-[#120f18]/80 p-1">
                {steps.map((s) => {
                  const Icon = s.icon;
                  const active = step === s.num;
                  const completed = step > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => setStep(s.num)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[11px] font-semibold transition-all ${
                        active
                          ? "bg-[#ff4d94] text-white shadow-[0_6px_18px_-6px_rgba(255,46,136,0.85)]"
                          : completed
                            ? "bg-[#ff4d94]/16 text-[#ffd6e9]"
                            : "text-[#9f8a96] hover:text-[#fff5f9]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 1: 12-LANGUAGE SELECTOR */}
            {step === 1 && (
              <div className="mt-5">
                <div className="text-center">
                  <h2
                    id="language-gate-title"
                    className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fff5f9] sm:text-2xl"
                  >
                    {previewDict.gate.heading}
                  </h2>
                  <p className="mt-1 text-xs text-[#b6a3ae]">
                    {selectedMeta.greeting}
                  </p>
                </div>

                <div className="mt-4 grid max-h-[42vh] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                  {LANGUAGE_OPTIONS.map((option) => {
                    const isSelected = selectedLang === option.code;
                    const isRecommended = recommendedLang === option.code;

                    return (
                      <button
                        key={option.code}
                        id={`gate-lang-${option.code}`}
                        type="button"
                        onClick={() => {
                          setPickedLang(option.code);
                          if (externalOpen) setLanguage(option.code);
                        }}
                        className={`relative flex items-center justify-between rounded-2xl border px-3 py-2.5 text-left transition-all ${
                          isSelected
                            ? "border-[#ff4d94]/85 bg-[#ff4d94]/18 shadow-[0_0_20px_-8px_rgba(255,77,148,0.7)]"
                            : "border-[#ffb6d9]/14 bg-[#14111a]/75 hover:border-[#ffb6d9]/35"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="text-lg leading-none" aria-hidden="true">
                            {option.flag}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#fff5f9]">
                              {option.nativeName}
                            </p>
                            <p className="truncate text-[10px] text-[#9e8a96]">
                              {isRecommended ? (
                                <span className="inline-flex items-center gap-0.5 text-[#ffb6d9]">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  {previewDict.gate.recommended}
                                </span>
                              ) : (
                                option.englishName
                              )}
                            </p>
                          </div>
                        </div>

                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#ff4d94]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={finishWizard}
                    className="rounded-full px-4 py-2.5 text-xs font-medium text-[#b6a3ae] hover:text-[#fff5f9]"
                  >
                    {previewOnboarding.skipAndEnter}
                  </button>
                  <button
                    id="gate-step1-next-btn"
                    type="button"
                    onClick={() => {
                      setLanguage(selectedLang);
                      setStep(2);
                    }}
                    className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold sm:text-sm"
                  >
                    <span>{previewOnboarding.nextButton}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: GMAIL LOGIN OR CONTINUE WITHOUT GMAIL (GUEST) */}
            {step === 2 && (
              <div className="mt-5">
                <div className="text-center">
                  <h2
                    id="language-gate-title"
                    className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fff5f9] sm:text-2xl"
                  >
                    {previewOnboarding.authHeading}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#b6a3ae]">
                    {previewOnboarding.authSubheading}
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  {user?.mode === "google" ? (
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ff4d94]/25 text-sm font-bold text-[#ffd6e9]">
                          {user.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-emerald-300">
                            {previewOnboarding.gmailSignedInAs}
                          </p>
                          <p className="truncate text-sm font-bold text-[#fff5f9]">
                            {user.name}
                          </p>
                          <p className="truncate text-[11px] text-[#c7b3be]">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={signOut}
                        className="inline-flex items-center gap-1 rounded-full border border-[#ffb6d9]/22 px-3 py-1.5 text-[11px] text-[#e5d2dc] hover:border-[#ff4d94]"
                      >
                        <LogOut className="h-3 w-3" />
                        <span>{previewOnboarding.signOutBtn}</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Genuine Google Identity Services Login */}
                      <GoogleSignInButton onSuccess={() => setStep(3)} />

                      {/* Instant 1-Tap Guest Mode ("Continue without Gmail") */}
                      <button
                        id="gate-continue-guest-btn"
                        type="button"
                        onClick={() => {
                          continueAsGuest();
                          setStep(3);
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-full border border-[#ffb6d9]/26 bg-[#17121f]/90 px-5 py-3.5 text-sm font-semibold text-[#fff5f9] transition-all hover:border-[#ff4d94]/60 hover:bg-[#ff4d94]/14"
                      >
                        <UserCheck className="h-4 w-4 text-[#ffb6d9]" />
                        <span>{previewOnboarding.guestContinueBtn}</span>
                      </button>
                      <p className="text-center text-[11px] text-[#9b8693]">
                        {previewOnboarding.guestHint}
                      </p>
                    </>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/16 px-4 py-2.5 text-xs font-medium text-[#d4c1cc] hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{previewOnboarding.backButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold sm:text-sm"
                  >
                    <span>{previewOnboarding.nextButton}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: PHONE BACKGROUND LIVE PUSH + INSTALL WEB APP */}
            {step === 3 && (
              <div className="mt-5">
                <div className="text-center">
                  <h2
                    id="language-gate-title"
                    className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fff5f9] sm:text-2xl"
                  >
                    {previewOnboarding.setupHeading}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#b6a3ae]">
                    {previewOnboarding.setupSubheading}
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  {/* A. Background Push Notification Box */}
                  <div className="rounded-2xl border border-[#ff4d94]/32 bg-[#16111e]/85 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff4d94]/20 text-[#ff4d94]">
                          <BellRing className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#fff5f9]">
                            {previewOnboarding.bgPushTitle}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#b6a3ae]">
                            {previewOnboarding.bgPushDesc}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {notifGranted ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/18 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {pushState === "subscribed"
                              ? previewOnboarding.bgPushActiveBadge
                              : previewDict.pwa.alertsEnabledBadge}
                          </span>
                        </span>
                      ) : (
                        <button
                          id="gate-enable-bg-push-btn"
                          type="button"
                          disabled={pushState === "loading"}
                          onClick={handleEnableBackgroundPush}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#ff4d94] px-4 py-2 text-xs font-semibold text-white transition-all hover:brightness-110 disabled:opacity-60"
                        >
                          <BellRing className="h-3.5 w-3.5" />
                          <span>{previewOnboarding.bgPushEnableBtn}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={downloadDailyLiveCalendarIcs}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/22 bg-[#120f18] px-3.5 py-2 text-xs font-medium text-[#ffd6e9] hover:border-[#ff4d94]/50"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-[#ff4d94]" />
                        <span>.ics Alarm</span>
                      </button>
                    </div>

                    {pushState === "local_only" && (
                      <p className="mt-2 text-[11px] text-[#d9c0cd]">
                        {previewOnboarding.bgPushServerPending}
                      </p>
                    )}
                    {platform === "ios-safari" && !isStandalone && (
                      <p className="mt-2 text-[11px] text-[#ffb6d9]">
                        💡 {previewDict.pwa.alertsIosInstallFirst}
                      </p>
                    )}
                  </div>

                  {/* B. Install Web App Box */}
                  <div className="rounded-2xl border border-[#ffb6d9]/16 bg-[#13101a]/85 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#ffb6d9]/35">
                          <Image
                            src={withBasePath("/icons/icon-192.png")}
                            alt="VJ Dolly App Icon"
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#fff5f9]">
                            {previewOnboarding.installStepTitle}
                          </p>
                          <p className="text-xs text-[#a994a0]">
                            {previewOnboarding.installStepDesc}
                          </p>
                        </div>
                      </div>

                      {isStandalone ? (
                        <span className="shrink-0 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                          {previewDict.pwa.installedBadge}
                        </span>
                      ) : (
                        <button
                          id="gate-install-app-btn"
                          type="button"
                          onClick={handleInstallAction}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#ff4d94]/55 bg-[#ff4d94]/18 px-3.5 py-2 text-xs font-semibold text-[#fff5f9] hover:bg-[#ff4d94]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{previewDict.nav.installApp}</span>
                        </button>
                      )}
                    </div>

                    {showInlineGuide && (
                      <div className="mt-3 space-y-1.5 rounded-xl border border-[#ffb6d9]/14 bg-[#0d0a12]/90 p-3 text-[11px] leading-relaxed text-[#e3d1db]">
                        <p className="font-semibold text-[#ffb6d9]">
                          iPhone (Safari):
                        </p>
                        <p>{previewDict.pwa.iosStep1}</p>
                        <p>{previewDict.pwa.iosStep2}</p>
                        <p className="pt-1 font-semibold text-[#ffb6d9]">
                          Android (Chrome / Samsung):
                        </p>
                        <p>{previewDict.pwa.androidStep1}</p>
                        <p>{previewDict.pwa.androidStep2}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Final Enter Portal CTA */}
                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/16 px-4 py-2.5 text-xs font-medium text-[#d4c1cc] hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{previewOnboarding.backButton}</span>
                  </button>

                  <button
                    id="gate-enter-portal-btn"
                    type="button"
                    onClick={finishWizard}
                    className="btn-dolly-primary inline-flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
                  >
                    <span>{previewOnboarding.finishButton}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
