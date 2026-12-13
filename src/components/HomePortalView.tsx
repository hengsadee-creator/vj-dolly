"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  Image as ImageIcon,
  Link2,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import type { DriveMomentsPayload } from "@/lib/drive";
import { ClockScheduleModule } from "./ClockScheduleModule";
import { DualLinksHub } from "./DualLinksHub";
import { HeroSection } from "./HeroSection";
import { MomentsGallery } from "./MomentsGallery";
import { usePortal } from "./PortalShell";
import { PwaInstallAlertHub } from "./PwaInstallAlertHub";

interface HomePortalViewProps {
  initialMoments: DriveMomentsPayload;
}

export function HomePortalView({ initialMoments }: HomePortalViewProps) {
  const { dict, pages } = useLanguage();
  const { liveStatus } = usePortal();

  const hubCards = [
    {
      href: "/about",
      title: pages.aboutTitle,
      desc: pages.aboutLead,
      icon: Sparkles,
      tag: dict.nav.about,
    },
    {
      href: "/schedule",
      title: dict.clock.regularScheduleTitle,
      desc: pages.worldClockSubtitle,
      icon: CalendarClock,
      tag: dict.nav.schedule,
    },
    {
      href: "/links",
      title: dict.links.sectionTitle,
      desc: dict.links.sectionSubtitle,
      icon: Link2,
      tag: dict.nav.links,
    },
    {
      href: "/moments",
      title: dict.gallery.title,
      desc: dict.gallery.subtitle,
      icon: ImageIcon,
      tag: dict.nav.moments,
    },
  ];

  return (
    <>
      <HeroSection liveStatus={liveStatus} />
      <ClockScheduleModule isLive={liveStatus.isLive} />

      {/* Multi-Page Editorial Directory Strip */}
      <section className="mx-auto mt-14 w-full max-w-6xl px-4 sm:mt-20 sm:px-6">
        <div className="mb-6 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ff4d94] uppercase">
              MULTI-PAGE OFFICIAL SITE
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-[#fff5f9] sm:text-3xl">
              {pages.exploreHubTitle}
            </h2>
          </div>
          <p className="max-w-md text-xs text-[#b6a3ae] sm:text-sm">
            {pages.exploreHubSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {hubCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.href}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.05 }}
              >
                <Link
                  href={card.href}
                  className="glass-dolly glass-card-interactive group flex h-full flex-col justify-between rounded-[24px] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#ffb6d9]/20 bg-[#ff4d94]/14 text-[#ffb6d9] group-hover:bg-[#ff4d94] group-hover:text-white">
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <span className="rounded-full border border-[#ffb6d9]/16 px-2.5 py-0.5 text-[10px] font-semibold text-[#ffd6e9]">
                        {card.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9]">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#b6a3ae]">
                      {card.desc}
                    </p>
                  </div>

                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffb6d9] group-hover:text-[#ff4d94]">
                    <span>{pages.viewPageCta}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      <PwaInstallAlertHub />
      <DualLinksHub liveStatus={liveStatus} />
      <MomentsGallery initialMoments={initialMoments} />

      {/* Bottom CTA banner to dedicated Schedule & World Clock */}
      <section className="mx-auto mt-14 w-full max-w-6xl px-4 sm:px-6">
        <Link
          href="/schedule"
          className="glass-dolly glass-card-interactive flex flex-col items-center justify-between gap-4 rounded-[28px] p-6 text-center sm:flex-row sm:text-left"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
              <BellRing className="h-5 w-5" />
            </div>
            <div>
              <p className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9]">
                {pages.worldClockTitle}
              </p>
              <p className="text-xs text-[#b6a3ae]">{pages.worldClockSubtitle}</p>
            </div>
          </div>
          <span className="btn-dolly-primary inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold">
            <span>{dict.nav.schedule}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>
    </>
  );
}
