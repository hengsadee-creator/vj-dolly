"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  MapPin,
  Radio,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import { usePortal } from "./PortalShell";

export function AboutPageView() {
  const { dict, pages } = useLanguage();
  const { liveStatus } = usePortal();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const isLive = Boolean(liveStatus?.isLive);

  const specs = [
    { label: pages.specStageName, value: `${PROFILE_CONFIG.stageName} (${PROFILE_CONFIG.displayName})` },
    { label: pages.specRole, value: dict.hero.role },
    { label: pages.specRoom, value: PROFILE_CONFIG.agencyDisplayName },
    {
      label: pages.specSchedule,
      value: `${PROFILE_CONFIG.schedule.displayRange} ${PROFILE_CONFIG.schedule.timezoneLabel}`,
    },
    { label: pages.specLocation, value: "Thailand 🇹🇭" },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-28 pb-8 sm:px-6 sm:pt-36">
      {/* Editorial Artist Header */}
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-7"
        >
          <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ff4d94] uppercase">
            {pages.aboutEyebrow}
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-extrabold tracking-tight text-[#fff5f9] sm:text-6xl">
            {pages.aboutTitle}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#d9c6d1] sm:text-lg">
            {pages.aboutLead}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={
                isLive
                  ? `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`
                  : `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
            >
              {isLive && <Radio className="h-4 w-4" />}
              <span>
                {isLive
                  ? `🔴 LIVE NOW — ${dict.hero.joinLiveCta}`
                  : dict.links.items.tiktokProfile.title}
              </span>
            </a>
            <Link
              href="/moments"
              className="inline-flex items-center gap-2 rounded-full border border-[#ffb6d9]/24 bg-[#16121c]/80 px-5 py-3 text-sm font-medium text-[#f5e3ed] hover:border-[#ff4d94]/50 hover:text-white"
            >
              <span>{dict.nav.moments}</span>
              <ArrowRight className="h-4 w-4 text-[#ffb6d9]" />
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-2 gap-3 lg:col-span-5"
        >
          <div className="relative aspect-[3/4] overflow-hidden rounded-[26px] border border-[#ffb6d9]/22">
            <Image
              src={PROFILE_CONFIG.heroAssets.primaryPortrait}
              alt="VJ Dolly Official Portrait"
              fill
              sizes="(max-width: 1024px) 45vw, 240px"
              className="object-cover"
              style={{ objectPosition: "50% 22%" }}
              priority
            />
          </div>
          <div className="relative mt-6 aspect-[3/4] overflow-hidden rounded-[26px] border border-[#ffb6d9]/22">
            <Image
              src={PROFILE_CONFIG.heroAssets.stagePortrait}
              alt="VJ Dolly on Stage at TOP-1919"
              fill
              sizes="(max-width: 1024px) 45vw, 240px"
              className="object-cover"
              style={{ objectPosition: "50% 62%" }}
              priority
            />
          </div>
        </motion.div>
      </div>

      {/* Story + Verified Specs */}
      <div className="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="glass-dolly rounded-[30px] p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#ffb6d9]">
            <Sparkles className="h-4 w-4 text-[#ff4d94]" />
            <span>{pages.storyTitle}</span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#d9c7d2] sm:text-base">
            {pages.storyBody1}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#c6b2bd] sm:text-base">
            {pages.storyBody2}
          </p>

          <div className="mt-6 rounded-2xl border border-[#ff4d94]/25 bg-[#ff4d94]/10 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-[#ffd6e9]">
              <MapPin className="h-4 w-4 text-[#ff4d94]" />
              <span>{pages.stageCardTitle}</span>
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#d5c1cc]">
              {pages.stageCardBody}
            </p>
          </div>
        </div>

        <div className="glass-dolly rounded-[30px] p-6 sm:p-8 lg:col-span-5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#fff5f9]">
            {pages.profileSpecsTitle}
          </h2>
          <dl className="mt-5 divide-y divide-[#ffb6d9]/12">
            {specs.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <dt className="text-[#a994a0]">{item.label}</dt>
                <dd className="text-right font-semibold text-[#fff5f9]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* SEO FAQ Accordion */}
      <section className="mt-14">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#fff5f9] sm:text-3xl">
          {pages.faqTitle}
        </h2>
        <div className="mt-5 space-y-3">
          {pages.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.q}
                className="glass-dolly overflow-hidden rounded-2xl"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="text-sm font-semibold text-[#fff5f9] sm:text-base">
                    {faq.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#ffb6d9] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#ffb6d9]/10 px-5 pt-3 pb-4 text-xs leading-relaxed text-[#cbb7c3] sm:text-sm">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
