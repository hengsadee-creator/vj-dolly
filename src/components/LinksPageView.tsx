"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { DualLinksHub } from "./DualLinksHub";
import { usePortal } from "./PortalShell";

export function LinksPageView() {
  const { pages } = useLanguage();
  const { liveStatus } = usePortal();
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? window.location.origin +
        (process.env.NEXT_PUBLIC_BASE_PATH ?? "") +
        "/"
      : "https://hengsadee-creator.github.io/vj-dolly/";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "VJ Dolly — Official Moments & Global Fan App",
          text: "Hi! Follow VJ Dolly (@naomimouymumu) • Dance VJ Thailand @TOP-1919 / top 191 💕",
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled
      }
    }
    void handleCopy();
  };

  return (
    <div className="pt-12 pb-8 sm:pt-16">
      <DualLinksHub liveStatus={liveStatus} />

      {/* Shareable Portal Card (helps fans discover Dolly outside TikTok!) */}
      <section className="mx-auto mt-12 w-full max-w-6xl px-4 sm:px-6">
        <div className="glass-dolly flex flex-col items-center justify-between gap-5 rounded-[30px] p-6 text-center sm:flex-row sm:p-8 sm:text-left">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#fff5f9]">
              {pages.shareCardTitle}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-[#b6a3ae]">
              {pages.shareCardSubtitle}
            </p>
            <p className="mt-2 font-mono text-xs text-[#ffb6d9]">{shareUrl}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-2 rounded-full border border-[#ffb6d9]/25 bg-[#16121e] px-5 py-3 text-xs font-semibold text-[#fff5f9] transition-colors hover:border-[#ff4d94]"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4 text-[#ffb6d9]" />
              )}
              <span>{copied ? pages.copiedLinkBtn : pages.copyLinkBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-semibold"
            >
              <Share2 className="h-4 w-4" />
              <span>{pages.shareNativeBtn}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
