"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, Check, ChevronDown, Download, Globe } from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import { useLanguage } from "@/i18n/LanguageContext";

interface FloatingHeaderProps {
  isLive?: boolean;
  isStandalone?: boolean;
  onQuickInstall?: () => void;
}

export function FloatingHeader({
  isLive = false,
  isStandalone = false,
  onQuickInstall,
}: FloatingHeaderProps) {
  const { lang, dict, currentOption, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:top-5 sm:px-6">
      <nav
        aria-label="Primary Navigation"
        className="glass-dolly-pill flex w-full max-w-4xl items-center justify-between gap-2 rounded-full px-2.5 py-2 sm:px-3.5"
      >
        {/* Left: Mini Idol Identity */}
        <a
          href="#top"
          className="group flex items-center gap-2.5 rounded-full pr-1 transition-opacity hover:opacity-90"
        >
          <div className="relative h-8 w-8 overflow-hidden rounded-full border border-[#ffb6d9]/45">
            <Image
              src={PROFILE_CONFIG.heroAssets.avatar}
              alt={PROFILE_CONFIG.stageName}
              fill
              sizes="32px"
              className="object-cover object-top"
            />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-[family-name:var(--font-display)] text-sm font-bold tracking-[0.12em] text-[#fff5f9]">
              DOLLY
            </span>
            <span className="hidden font-[family-name:var(--font-editorial)] text-xs italic text-[#ffb6d9]/80 md:inline">
              Thailand
            </span>
          </div>
        </a>

        {/* Center: Minimal Anchor Links (Desktop/Tablet) */}
        <div className="hidden items-center gap-0.5 sm:flex">
          <a
            href="#schedule"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-[#d4c2cc] transition-colors hover:bg-[#ff4d94]/12 hover:text-[#fff5f9]"
          >
            {dict.nav.schedule}
          </a>
          <a
            href="#alerts"
            className="relative inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#d4c2cc] transition-colors hover:bg-[#ff4d94]/12 hover:text-[#fff5f9]"
          >
            <BellRing className="h-3.5 w-3.5 text-[#ff4d94]" />
            <span>{dict.nav.alerts}</span>
            {isLive && (
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#ff4d94]" />
            )}
          </a>
          <a
            href="#links"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-[#d4c2cc] transition-colors hover:bg-[#ff4d94]/12 hover:text-[#fff5f9]"
          >
            {dict.nav.links}
          </a>
          <a
            href="#moments"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-[#d4c2cc] transition-colors hover:bg-[#ff4d94]/12 hover:text-[#fff5f9]"
          >
            {dict.nav.moments}
          </a>
        </div>

        {/* Right: Quick Get App Pill + Persistent Globe Language Switcher */}
        <div className="flex items-center gap-1.5">
          {!isStandalone && (
            <button
              id="header-install-app-btn"
              type="button"
              onClick={onQuickInstall}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/45 bg-[#ff4d94]/18 px-2.5 py-1.5 text-[11px] font-semibold text-[#ffd6e9] transition-all hover:bg-[#ff4d94] hover:text-white sm:px-3 sm:text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{dict.nav.installApp}</span>
            </button>
          )}

          <div ref={menuRef} className="relative">
            <button
              id="header-language-switcher"
              type="button"
              aria-expanded={open}
              aria-haspopup="listbox"
              onClick={() => setOpen((prev) => !prev)}
              className="flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/20 bg-[#ff4d94]/10 px-2.5 py-1.5 text-xs font-medium text-[#fff5f9] transition-all hover:border-[#ff4d94]/50 hover:bg-[#ff4d94]/18 sm:px-3"
            >
              <Globe className="h-3.5 w-3.5 text-[#ffb6d9]" />
              <span aria-hidden="true">{currentOption.flag}</span>
              <span className="uppercase tracking-wider">{lang}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#ffb6d9]/80 transition-transform duration-200 ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {open && (
                <motion.div
                  role="listbox"
                  aria-label={dict.nav.language}
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className="glass-dolly-pill absolute right-0 mt-2.5 w-52 overflow-hidden rounded-2xl p-1.5 shadow-2xl"
                >
                  {LANGUAGE_OPTIONS.map((option) => {
                    const active = option.code === lang;
                    return (
                      <button
                        key={option.code}
                        id={`switcher-lang-${option.code}`}
                        role="option"
                        aria-selected={active}
                        type="button"
                        onClick={() => {
                          setLanguage(option.code);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                          active
                            ? "bg-[#ff4d94]/22 font-semibold text-[#fff5f9]"
                            : "text-[#d5c3cd] hover:bg-[#ff4d94]/10 hover:text-[#fff5f9]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="text-base leading-none">
                            {option.flag}
                          </span>
                          <span>{option.nativeName}</span>
                        </span>
                        {active && (
                          <Check className="h-3.5 w-3.5 text-[#ff4d94]" />
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>
    </header>
  );
}
