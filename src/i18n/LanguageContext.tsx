"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  DEFAULT_LANG,
  DICTIONARIES,
  LANGUAGE_OPTIONS,
  SUPPORTED_LANG_CODES,
  detectBrowserLanguage,
} from "./dictionaries";
import { ONBOARDING_COPY, type OnboardingCopy } from "./onboardingDictionaries";
import { PAGES_EXTRA_COPY, type PagesExtraCopy } from "./pagesCopy";
import type { Dictionary, LanguageOption, SupportedLang } from "./types";

const STORAGE_KEY = "vj_dolly_preferred_lang_v1";
const LANG_EVENT = "vj-dolly-lang-change";

interface LanguageContextValue {
  lang: SupportedLang;
  locale: string;
  dict: Dictionary;
  onboarding: OnboardingCopy;
  pages: PagesExtraCopy;
  currentOption: LanguageOption;
  recommendedLang: SupportedLang;
  showFirstVisitGate: boolean;
  isHydrated: boolean;
  setLanguage: (lang: SupportedLang) => void;
  completeFirstVisitGate: (lang: SupportedLang) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function isSupportedLang(value: string | null): value is SupportedLang {
  return value !== null && SUPPORTED_LANG_CODES.includes(value as SupportedLang);
}

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANG_EVENT, callback);
  };
}

function getSavedLangSnapshot(): SupportedLang | null {
  try {
    const queryLangRaw = new URLSearchParams(window.location.search).get("lang");
    const queryLang = queryLangRaw === "zh" ? "zh-CN" : queryLangRaw;
    if (isSupportedLang(queryLang)) return queryLang;

    const raw = window.localStorage.getItem(STORAGE_KEY);
    const saved = raw === "zh" ? "zh-CN" : raw;
    return isSupportedLang(saved) ? saved : null;
  } catch {
    return null;
  }
}

function getServerSavedLangSnapshot(): SupportedLang | null {
  return null;
}

function subscribeNoop() {
  return () => {};
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const savedLang = useSyncExternalStore(
    subscribeStorage,
    getSavedLangSnapshot,
    getServerSavedLangSnapshot
  );

  const recommendedLang = useSyncExternalStore(
    subscribeNoop,
    detectBrowserLanguage,
    () => DEFAULT_LANG
  );

  const lang: SupportedLang = savedLang ?? (isHydrated ? recommendedLang : DEFAULT_LANG);
  const showFirstVisitGate = isHydrated && savedLang === null;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLanguage = useCallback((nextLang: SupportedLang) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLang);
      const url = new URL(window.location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.delete("lang");
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // Ignore storage quota / private mode restrictions
    }
    window.dispatchEvent(new Event(LANG_EVENT));
  }, []);

  const completeFirstVisitGate = useCallback(
    (chosenLang: SupportedLang) => {
      setLanguage(chosenLang);
    },
    [setLanguage]
  );

  const currentOption = useMemo(
    () =>
      LANGUAGE_OPTIONS.find((opt) => opt.code === lang) ?? LANGUAGE_OPTIONS[0],
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      locale: currentOption.locale,
      dict: DICTIONARIES[lang],
      onboarding: ONBOARDING_COPY[lang],
      pages: PAGES_EXTRA_COPY[lang],
      currentOption,
      recommendedLang,
      showFirstVisitGate,
      isHydrated,
      setLanguage,
      completeFirstVisitGate,
    }),
    [
      lang,
      currentOption,
      recommendedLang,
      showFirstVisitGate,
      isHydrated,
      setLanguage,
      completeFirstVisitGate,
    ]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
