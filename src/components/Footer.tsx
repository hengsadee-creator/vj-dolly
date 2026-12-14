"use client";

import Link from "next/link";
import { ArrowUp, Coins, Heart } from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";

export function Footer() {
  const { lang, dict } = useLanguage();
  const coinLink = PROFILE_CONFIG.personalLinks.find(
    (l) => l.labelKey === "fanSupport"
  );

  const internalLinks = [
    { href: "/", label: dict.nav.home },
    { href: "/call", label: lang === "th" ? "วิดีโอคอล" : "Video Call" },
    { href: "/moments", label: dict.nav.moments },
    { href: "/schedule", label: dict.nav.schedule },
    { href: "/links", label: dict.nav.links },
    { href: "/promo", label: "Promo Kit" },
    { href: "/about", label: dict.nav.about },
    { href: "/profile", label: lang === "th" ? "โปรไฟล์" : "Profile" },
    { href: "/admin", label: "VJ Admin" },
  ];

  return (
    <footer className="mx-auto mt-20 w-full max-w-6xl px-4 pb-24 sm:mt-28 sm:px-6 md:pb-12">
      <div className="glass-dolly flex flex-col gap-6 rounded-[28px] px-6 py-7">
        {/* Multi-page SEO Site Map Row */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-b border-[#ffb6d9]/12 pb-5 sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="font-[family-name:var(--font-display)] text-lg font-extrabold tracking-[0.16em] text-[#fff5f9]">
              VJ DOLLY
            </span>
            <span className="font-[family-name:var(--font-editorial)] text-sm italic text-[#ffb6d9]">
              Official Moments
            </span>
          </div>

          <nav aria-label="Footer Navigation" className="flex flex-wrap items-center justify-center gap-3">
            {internalLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-xs font-medium text-[#cbb7c3] transition-colors hover:text-[#ff4d94]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Credits & Official Channel Buttons */}
        <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="flex items-center justify-center gap-1.5 text-xs text-[#b6a3ae] sm:justify-start">
              <Heart className="h-3.5 w-3.5 fill-[#ff4d94] text-[#ff4d94]" />
              <span>{dict.footer.craftedFor}</span>
            </p>
            <p className="mt-1 text-[11px] text-[#8d7985]">
              {dict.footer.dailyLiveReminder}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {coinLink && (
              <a
                href={coinLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/45 bg-[#ff4d94]/18 px-4 py-2 text-xs font-semibold text-[#ffd6e9] transition-colors hover:bg-[#ff4d94] hover:text-white"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>TikTok Coins</span>
              </a>
            )}
            <a
              href={`https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#ffb6d9]/18 bg-[#15111c]/80 px-3.5 py-2 text-xs font-semibold text-[#ffd6e9] transition-colors hover:border-[#ff4d94]/50 hover:text-white"
            >
              @{PROFILE_CONFIG.tiktokUsername}
            </a>
            <a
              href={`https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#ffb6d9]/18 bg-[#15111c]/80 px-3.5 py-2 text-xs font-medium text-[#d4c1cc] transition-colors hover:border-[#ffb6d9]/40 hover:text-white"
            >
              {PROFILE_CONFIG.agencyDisplayName}
            </a>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/18 bg-[#15111c]/80 px-3.5 py-2 text-xs font-medium text-[#ffb6d9] transition-colors hover:border-[#ff4d94]/50 hover:text-white"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>{dict.footer.backToTop}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
