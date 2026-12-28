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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#09080c]/96 backdrop-blur-2xl lg:hidden"
      style={{
        paddingTop: "0.35rem",
        paddingBottom: "max(0.45rem, env(safe-area-inset-bottom, 0px))",
        paddingLeft: "max(0.5rem, env(safe-area-inset-left, 0px))",
        paddingRight: "max(0.5rem, env(safe-area-inset-right, 0px))",
      }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center gap-1">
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
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 transition-colors active:scale-95 ${
                isActive
                  ? "bg-[#e85d8a]/18 text-[#faf6f8]"
                  : "text-[#a699a1] hover:text-white"
              }`}
            >
              <span className="relative">
                <Icon
                  className={`h-4.5 w-4.5 ${
                    isActive || item.highlight
                      ? "text-[#e85d8a]"
                      : "text-[#c7bcc2]"
                  }`}
                />
                {item.liveDot && isLive && (
                  <span className="absolute -top-0.5 -right-1 flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e85d8a]" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e85d8a]" />
                  </span>
                )}
              </span>
              <span className="max-w-full truncate px-0.5 text-[10px] font-medium">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
