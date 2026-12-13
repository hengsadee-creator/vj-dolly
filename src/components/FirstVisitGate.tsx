"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { DICTIONARIES, LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import { useLanguage } from "@/i18n/LanguageContext";
import type { SupportedLang } from "@/i18n/types";

export function FirstVisitGate() {
  const {
    showFirstVisitGate,
    recommendedLang,
    completeFirstVisitGate,
    isHydrated,
  } = useLanguage();
  const [pickedLang, setPickedLang] = useState<SupportedLang | null>(null);
  const selectedLang = pickedLang ?? recommendedLang;

  useEffect(() => {
    if (!showFirstVisitGate) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [showFirstVisitGate]);

  const previewDict = DICTIONARIES[selectedLang];
  const selectedMeta =
    LANGUAGE_OPTIONS.find((l) => l.code === selectedLang) ??
    LANGUAGE_OPTIONS[0];

  return (
    <AnimatePresence>
      {isHydrated && showFirstVisitGate && (
        <motion.div
          id="first-visit-language-gate"
          role="dialog"
          aria-modal="true"
          aria-labelledby="language-gate-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.32 } }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-6"
          style={{
            background:
              "radial-gradient(circle at 50% 15%, rgba(255, 46, 136, 0.22) 0%, rgba(9, 9, 13, 0.92) 56%, rgba(9, 9, 13, 0.97) 100%)",
            backdropFilter: "blur(26px)",
            WebkitBackdropFilter: "blur(26px)",
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="glass-dolly relative w-full max-w-lg rounded-[32px] p-6 sm:p-8"
          >
            {/* Subtle top ambient highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full opacity-45 blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(255, 77, 148, 0.55) 0%, transparent 70%)",
              }}
            />

            {/* Idol portrait & welcome heading */}
            <div className="relative flex flex-col items-center text-center">
              <div className="relative mb-4">
                <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-[#ff4d94] via-[#ffb6d9] to-[#ff2e88] opacity-75 blur-[3px]" />
                <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-[#ffd6e9]/50 bg-[#121016]">
                  <Image
                    src={PROFILE_CONFIG.heroAssets.avatar}
                    alt={PROFILE_CONFIG.stageName}
                    fill
                    sizes="80px"
                    className="object-cover object-top"
                    priority
                  />
                </div>
                <span className="absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full border border-[#ffb6d9]/40 bg-[#18141e] text-xs shadow-lg">
                  🇹🇭
                </span>
              </div>

              <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ffb6d9]/85 uppercase">
                {previewDict.gate.eyebrow}
              </p>

              <h2
                id="language-gate-title"
                className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#fff5f9] sm:text-3xl"
              >
                {previewDict.gate.heading}
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#b6a3ae]">
                {selectedMeta.greeting}
              </p>
            </div>

            {/* 7-Language Selector Grid */}
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-2">
              {LANGUAGE_OPTIONS.map((option, idx) => {
                const isSelected = selectedLang === option.code;
                const isRecommended = recommendedLang === option.code;
                const isLastOdd =
                  idx === LANGUAGE_OPTIONS.length - 1 &&
                  LANGUAGE_OPTIONS.length % 2 === 1;

                return (
                  <button
                    key={option.code}
                    id={`gate-lang-${option.code}`}
                    type="button"
                    onClick={() => setPickedLang(option.code)}
                    className={`group relative flex items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition-all duration-200 ${
                      isLastOdd ? "col-span-2 sm:col-span-2" : ""
                    } ${
                      isSelected
                        ? "border-[#ff4d94]/80 bg-[#ff4d94]/16 shadow-[0_0_24px_-8px_rgba(255,77,148,0.65)]"
                        : "border-[#ffb6d9]/14 bg-[#14111a]/70 hover:border-[#ffb6d9]/35 hover:bg-[#ff4d94]/8"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xl leading-none" aria-hidden="true">
                        {option.flag}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[#fff5f9]">
                            {option.nativeName}
                          </span>
                          {isRecommended && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#ff4d94]/22 px-2 py-0.5 text-[10px] font-medium text-[#ffb6d9]">
                              <Sparkles className="h-2.5 w-2.5" />
                              {previewDict.gate.recommended}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#9e8a96]">
                          {option.englishName}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isSelected
                          ? "border-[#ff4d94] bg-[#ff4d94] text-white"
                          : "border-[#ffb6d9]/25 bg-transparent text-transparent"
                      }`}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Enter Portal CTA */}
            <div className="mt-6 flex flex-col items-center gap-3">
              <button
                id="gate-enter-portal-btn"
                type="button"
                onClick={() => completeFirstVisitGate(selectedLang)}
                className="btn-dolly-primary flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold tracking-wide"
              >
                <span>{previewDict.gate.enterButton}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-center text-[11px] text-[#8d7985]">
                {previewDict.gate.rememberNote}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
