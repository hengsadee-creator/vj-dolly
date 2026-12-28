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
  Settings2,
  UserRound,
  Video,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useAuth } from "@/context/AuthContext";
import { LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";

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
  const ui = getPortalUiCopy(lang);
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
  const navItems = [
    { href: "/", label: dict.nav.home },
    { href: "/call", label: ui.navVideoCall, isCall: true },
    { href: "/moments", label: dict.nav.moments },
    { href: "/links", label: dict.nav.links, hasLiveDot: true },
  ];

  return (
    <header
      className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#09080c]/92 backdrop-blur-2xl lg:top-4 lg:border-b-0 lg:bg-transparent lg:px-6 lg:backdrop-blur-none"
      style={{
        paddingTop: "max(0.5rem, env(safe-area-inset-top, 0px))",
        paddingLeft: "max(0.75rem, env(safe-area-inset-left, 0px))",
        paddingRight: "max(0.75rem, env(safe-area-inset-right, 0px))",
      }}
    >
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 pb-2 lg:rounded-full lg:border lg:border-white/12 lg:bg-[#110f15]/90 lg:px-3.5 lg:py-2 lg:shadow-[0_16px_40px_-18px_rgba(0,0,0,0.88)] lg:backdrop-blur-2xl"
      >
        {/* Left: Cute Dolly Profile Identity */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-full pr-1 transition-opacity hover:opacity-90"
        >
          <div className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-[#f3c4d5]/65 shadow-[0_0_16px_-4px_rgba(232,93,138,0.55)]">
            <Image
              src={PROFILE_CONFIG.heroAssets.avatar}
              alt={PROFILE_CONFIG.stageName}
              fill
              sizes="36px"
              className="object-cover"
            />
          </div>
          <span className="font-[family-name:var(--font-display)] text-sm font-bold tracking-[0.12em] text-[#faf6f8]">
            DOLLY
          </span>
        </Link>

        {/* Center: Clean 4-Pillar Navigation Links (Desktop) */}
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
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#e85d8a]/22 font-semibold text-[#faf6f8]"
                    : "text-[#cfc4ca] hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {item.isCall && <Video className="h-3.5 w-3.5 text-[#e85d8a]" />}
                {item.hasLiveDot && (
                  <BellRing className="h-3 w-3 text-[#d9a679]" />
                )}
                <span>{item.label}</span>
                {item.hasLiveDot && isLive && (
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#e85d8a]" />
                )}
              </Link>
            );
          })}
        </div>

        {/* Right: Cute Fan Profile Pill + Settings + 13-Language Switcher */}
        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            id="header-profile-link"
            href="/profile"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#f3c4d5]/30 bg-[#e85d8a]/16 px-2.5 py-1 text-[11px] font-semibold text-[#f7dce6] transition-all hover:bg-[#e85d8a] hover:text-white sm:px-3 sm:text-xs"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e85d8a]/35 text-[9px] font-bold text-white">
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
            <span className="max-w-[64px] truncate sm:max-w-[80px]">
              {user?.name && user.name !== "Dolly's Fan"
                ? user.name.split(" ")[0]
                : ui.navProfile}
            </span>
          </Link>

          <button
            id="header-settings-btn"
            type="button"
            onClick={() => onOpenSettings(3)}
            aria-label={dict.nav.settings}
            title={dict.nav.settings}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-[#e7dde2] transition-colors hover:border-white/28 hover:text-white"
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
              className="flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#faf6f8] transition-all hover:border-white/28"
            >
              <Globe className="h-3.5 w-3.5 text-[#d9a679]" />
              <span aria-hidden="true">{currentOption.flag}</span>
              <span className="hidden uppercase tracking-wider sm:inline">
                {lang}
              </span>
              <ChevronDown
                className={`h-3 w-3 text-[#c7bcc2] transition-transform duration-200 ${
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
                  className="absolute right-0 mt-2.5 max-h-80 w-56 overflow-y-auto rounded-2xl border border-white/14 bg-[#110f15]/98 p-1.5 shadow-2xl backdrop-blur-2xl"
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
                            ? "bg-[#e85d8a]/22 font-semibold text-[#faf6f8]"
                            : "text-[#cfc4ca] hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="text-base leading-none">
                            {option.flag}
                          </span>
                          <span>{option.nativeName}</span>
                        </span>
                        {active && (
                          <Check className="h-3.5 w-3.5 text-[#e85d8a]" />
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
