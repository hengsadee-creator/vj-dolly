"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BellRing,
  Check,
  ChevronDown,
  Globe,
  MessageCircleHeart,
  Settings2,
  UserRound,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useAuth } from "@/context/AuthContext";
import { LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import { useLanguage } from "@/i18n/LanguageContext";

interface FloatingHeaderProps {
  isLive?: boolean;
  onOpenSettings: (step?: 1 | 2 | 3) => void;
}

export function FloatingHeader({
  isLive = false,
  onOpenSettings,
}: FloatingHeaderProps) {
  const pathname = usePathname();
  const { lang, dict, currentOption, setLanguage } = useLanguage();
  const { user } = useAuth();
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

  const normalizedPath = pathname?.replace(/\/$/, "") || "/";
  const isThai = lang === "th";
  const navItems = [
    { href: "/", label: dict.nav.home },
    { href: "/chat", label: isThai ? "แชท & คอล" : "Chat & Call", isChat: true },
    { href: "/moments", label: dict.nav.moments },
    { href: "/schedule", label: dict.nav.schedule, hasLiveDot: true },
    { href: "/links", label: dict.nav.links },
    { href: "/promo", label: isThai ? "โปรโมท" : "Promo" },
    { href: "/about", label: dict.nav.about },
  ];

  return (
    <header className="fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:top-5 sm:px-6">
      <nav
        aria-label="Primary Navigation"
        className="glass-dolly-pill flex w-full max-w-5xl items-center justify-between gap-2 rounded-full px-2.5 py-2 sm:px-3.5"
      >
        {/* Left: Mini Idol Identity */}
        <Link
          href="/"
          className="group flex items-center gap-2 rounded-full pr-1 transition-opacity hover:opacity-90"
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
          <span className="font-[family-name:var(--font-display)] text-sm font-bold tracking-[0.12em] text-[#fff5f9]">
            DOLLY
          </span>
        </Link>

        {/* Center: Multi-Page SEO Navigation Links (Desktop/Tablet) */}
        <div className="hidden items-center gap-0.5 lg:flex">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? normalizedPath === "/" || normalizedPath === "/vj-dolly"
                : normalizedPath.endsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#ff4d94]/24 font-semibold text-[#fff5f9]"
                    : "text-[#d4c2cc] hover:bg-[#ff4d94]/12 hover:text-[#fff5f9]"
                }`}
              >
                {item.isChat && (
                  <MessageCircleHeart className="h-3.5 w-3.5 text-[#ff4d94]" />
                )}
                {item.hasLiveDot && (
                  <BellRing className="h-3 w-3 text-[#ff4d94]" />
                )}
                <span>{item.label}</span>
                {item.hasLiveDot && isLive && (
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#ff4d94]" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Right: User Profile Pill + Settings Gear + 12-Language Switcher */}
        <div className="flex items-center gap-1.5">
          <Link
            id="header-profile-link"
            href="/profile"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/40 bg-[#ff4d94]/16 px-2.5 py-1 text-[11px] font-semibold text-[#ffd6e9] transition-all hover:bg-[#ff4d94] hover:text-white sm:px-3 sm:text-xs"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ff4d94]/35 text-[9px] font-bold text-white">
              {user?.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.picture}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound className="h-3 w-3" />
              )}
            </span>
            <span className="max-w-[70px] truncate">
              {user?.name?.split(" ")[0] || (isThai ? "โปรไฟล์" : "Profile")}
            </span>
          </Link>

          <button
            id="header-settings-btn"
            type="button"
            onClick={() => onOpenSettings(2)}
            aria-label={dict.nav.settings}
            title={dict.nav.settings}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ffb6d9]/20 bg-[#15111e] text-[#ffd6e9] transition-colors hover:border-[#ff4d94] hover:text-white"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>

          <div ref={menuRef} className="relative">
            <button
              id="header-language-switcher"
              type="button"
              aria-expanded={open}
              aria-haspopup="listbox"
              onClick={() => setOpen((prev) => !prev)}
              className="flex items-center gap-1 rounded-full border border-[#ffb6d9]/20 bg-[#ff4d94]/10 px-2.5 py-1.5 text-xs font-medium text-[#fff5f9] transition-all hover:border-[#ff4d94]/50 hover:bg-[#ff4d94]/18"
            >
              <Globe className="h-3.5 w-3.5 text-[#ffb6d9]" />
              <span aria-hidden="true">{currentOption.flag}</span>
              <span className="hidden uppercase tracking-wider sm:inline">
                {lang}
              </span>
              <ChevronDown
                className={`h-3 w-3 text-[#ffb6d9]/80 transition-transform duration-200 ${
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
                  className="glass-dolly-pill absolute right-0 mt-2.5 max-h-80 w-56 overflow-y-auto rounded-2xl p-1.5 shadow-2xl"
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
