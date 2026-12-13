"use client";

import { BellRing, Home, Image as ImageIcon, Link2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

interface MobileAppTabBarProps {
  isLive: boolean;
}

export function MobileAppTabBar({ isLive }: MobileAppTabBarProps) {
  const { dict } = useLanguage();

  const items = [
    { id: "tab-home", href: "#top", label: dict.nav.home, icon: Home },
    {
      id: "tab-alerts",
      href: "#alerts",
      label: dict.nav.alerts,
      icon: BellRing,
      highlight: true,
    },
    { id: "tab-links", href: "#links", label: dict.nav.links, icon: Link2 },
    {
      id: "tab-moments",
      href: "#moments",
      label: dict.nav.moments,
      icon: ImageIcon,
    },
  ];

  return (
    <nav
      aria-label="Mobile App Navigation"
      className="fixed inset-x-3 bottom-3 z-40 sm:hidden"
    >
      <div className="glass-dolly-pill grid grid-cols-4 items-center rounded-[26px] px-2 py-1.5 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.9)]">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.id}
              id={item.id}
              href={item.href}
              className="relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[#d6c2ce] transition-colors active:scale-95 hover:bg-[#ff4d94]/14 hover:text-[#fff5f9]"
            >
              <span className="relative">
                <Icon
                  className={`h-4.5 w-4.5 ${
                    item.highlight ? "text-[#ff4d94]" : "text-[#ffb6d9]"
                  }`}
                />
                {item.highlight && isLive && (
                  <span className="absolute -top-0.5 -right-1 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff2e88]" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff4d94]" />
                  </span>
                )}
              </span>
              <span className="text-[10px] font-medium tracking-wide">
                {item.label}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
