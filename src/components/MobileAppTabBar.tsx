"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellRing,
  Home,
  Image as ImageIcon,
  UserRound,
  Video,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";

interface MobileAppTabBarProps {
  isLive: boolean;
}

export function MobileAppTabBar({ isLive }: MobileAppTabBarProps) {
  const pathname = usePathname();
  const { lang, dict } = useLanguage();
  const ui = getPortalUiCopy(lang);
  const normalizedPath = pathname?.replace(/\/$/, "") || "/";

  const items = [
    { id: "tab-home", href: "/", label: dict.nav.home, icon: Home },
    {
      id: "tab-call",
      href: "/call",
      label: ui.navVideoCall,
      icon: Video,
      highlight: true,
    },
    {
      id: "tab-schedule",
      href: "/schedule",
      label: dict.nav.alerts,
      icon: BellRing,
      liveDot: true,
    },
    {
      id: "tab-moments",
      href: "/moments",
      label: dict.nav.moments,
      icon: ImageIcon,
    },
    {
      id: "tab-profile",
      href: "/profile",
      label: ui.navProfile,
      icon: UserRound,
    },
  ];

  return (
    <nav
      aria-label="Mobile App Navigation"
      className="fixed inset-x-2.5 bottom-3 z-40 lg:hidden"
    >
      <div className="glass-dolly-pill grid grid-cols-5 items-center rounded-[26px] px-1.5 py-1.5 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.9)]">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? normalizedPath === "/" || normalizedPath === "/vj-dolly"
              : normalizedPath.endsWith(item.href);

          return (
            <Link
              key={item.id}
              id={item.id}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 transition-colors active:scale-95 ${
                isActive
                  ? "bg-[#ff4d94]/22 text-[#fff5f9]"
                  : "text-[#cbb6c2] hover:bg-[#ff4d94]/10 hover:text-[#fff5f9]"
              }`}
            >
              <span className="relative">
                <Icon
                  className={`h-4 w-4 ${
                    isActive || item.highlight
                      ? "text-[#ff4d94]"
                      : "text-[#ffb6d9]"
                  }`}
                />
                {item.liveDot && isLive && (
                  <span className="absolute -top-0.5 -right-1 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff2e88]" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff4d94]" />
                  </span>
                )}
              </span>
              <span className="max-w-full truncate px-0.5 text-[9.5px] font-medium">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
