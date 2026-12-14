"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  ExternalLink,
  MoreHorizontal,
  ShieldAlert,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { getInAppBrowserCopy } from "@/i18n/inAppBrowserCopy";
import {
  buildAndroidChromeIntentUrl,
  getShareableCallUrl,
  type InAppBrowserInfo,
} from "@/lib/in-app-browser";

interface InAppBrowserOverlayProps {
  open: boolean;
  info: InAppBrowserInfo;
  targetPath?: string;
  allowDismiss?: boolean;
  onClose?: () => void;
}

export function InAppBrowserOverlay({
  open,
  info,
  targetPath = "/call",
  allowDismiss = true,
  onClose,
}: InAppBrowserOverlayProps) {
  const { lang } = useLanguage();
  const copy = getInAppBrowserCopy(lang);
  const [copied, setCopied] = useState(false);

  const shareUrl = getShareableCallUrl(targetPath);
  const chromeIntentUrl = buildAndroidChromeIntentUrl(targetPath);
  const isTopRight = info.pointerCorner === "top-right";

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        throw new Error("fallback");
      }
    } catch {
      // Reliable fallback for restricted TikTok/LINE/WeChat webviews
      try {
        const ta = document.createElement("textarea");
        ta.value = shareUrl;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, shareUrl.length);
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        // Ignore
      }
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 3500);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="in-app-browser-blocker"
          role="dialog"
          aria-modal="true"
          aria-labelledby="in-app-blocker-headline"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto px-4 py-14"
          style={{
            background:
              "radial-gradient(circle at 50% 15%, rgba(255, 46, 136, 0.28) 0%, rgba(9, 8, 14, 0.96) 58%, rgba(6, 5, 10, 0.99) 100%)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
          }}
        >
          {/* Animated Bouncing Visual Pointer — Top-Right (TikTok / IG / Android) */}
          {isTopRight && (
            <motion.div
              aria-hidden="true"
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 1.35, ease: "easeInOut" }}
              className="pointer-events-none fixed top-3 right-3 z-[130] flex items-center gap-2 rounded-full border border-[#ff4d94] bg-[#ff2e88] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_10px_32px_rgba(255,46,136,0.9)]"
            >
              <span>{copy.pointerTopRight}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </motion.div>
          )}

          {/* Animated Bouncing Visual Pointer — Bottom-Right (LINE / Telegram / FB iOS Safari Icon) */}
          {!isTopRight && (
            <motion.div
              aria-hidden="true"
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 1.35, ease: "easeInOut" }}
              className="pointer-events-none fixed right-3 bottom-4 z-[130] flex items-center gap-2 rounded-full border border-[#ff4d94] bg-[#ff2e88] px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_10px_32px_rgba(255,46,136,0.9)]"
            >
              <span>{copy.pointerBottomRight}</span>
              <ArrowDownRight className="h-4 w-4 shrink-0" />
            </motion.div>
          )}

          {/* Main Instruction Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28 }}
            className="glass-dolly relative my-auto w-full max-w-md rounded-[32px] border border-[#ff4d94]/45 p-6 shadow-[0_30px_90px_-15px_rgba(255,46,136,0.45)] sm:p-7"
          >
            {allowDismiss && onClose && (
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#16121e]/80 text-[#ffd6e9] hover:border-[#ff4d94] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Header */}
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#ff4d94]/45 bg-[#ff4d94]/18 text-[#ff4d94] shadow-[0_0_28px_-6px_rgba(255,46,136,0.75)]">
                <ShieldAlert className="h-7 w-7" />
              </div>

              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/25 bg-[#ff4d94]/15 px-3 py-1 text-[11px] font-bold text-[#ffd6e9]">
                <span>{info.appName ? `${info.appName} • ` : ""}{copy.badge}</span>
              </span>

              <h2
                id="in-app-blocker-headline"
                className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight text-[#fff5f9]"
              >
                {copy.headline}
              </h2>

              <p className="mt-2 text-xs leading-relaxed text-[#cbb6c2] sm:text-sm">
                {copy.subheadline}
              </p>
            </div>

            {/* Android Direct One-Tap Chrome Intent Breakout CTA */}
            {info.isAndroid && (
              <a
                id="in-app-open-chrome-btn"
                href={chromeIntentUrl}
                className="btn-dolly-primary mt-5 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-extrabold shadow-[0_14px_38px_-8px_rgba(255,46,136,0.85)]"
              >
                <ExternalLink className="h-4.5 w-4.5" />
                <span>{copy.openInChromeBtn}</span>
              </a>
            )}

            {/* Visual 2-Step Guide */}
            <div className="mt-5 space-y-2.5 rounded-2xl border border-[#ffb6d9]/16 bg-[#120e19]/90 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff4d94]/22 text-xs font-extrabold text-[#ff7bb6]">
                  1
                </span>
                <div className="flex flex-1 items-center justify-between gap-2 text-xs leading-relaxed text-[#f1e1ea]">
                  <span>
                    {isTopRight ? copy.step1TopRight : copy.step1BottomRight}
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#ffb6d9]/25 bg-[#1b1526] text-[#ffb6d9]">
                    {isTopRight ? (
                      <MoreHorizontal className="h-4 w-4" />
                    ) : (
                      <Compass className="h-4 w-4" />
                    )}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff4d94]/22 text-xs font-extrabold text-[#ff7bb6]">
                  2
                </span>
                <p className="text-xs leading-relaxed text-[#f1e1ea]">
                  {copy.step2OpenBrowser}
                </p>
              </div>
            </div>

            {/* One-Tap Copy Link Fallback */}
            <div className="mt-5">
              <p className="mb-2 text-center text-[11px] text-[#a994a0]">
                {copy.pasteHint}
              </p>

              <button
                id="in-app-copy-link-btn"
                type="button"
                onClick={() => void handleCopyLink()}
                className={`flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-extrabold transition-all active:scale-[0.98] ${
                  copied
                    ? "border border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow-[0_10px_28px_-8px_rgba(16,185,129,0.6)]"
                    : info.isAndroid
                      ? "border border-[#ffb6d9]/28 bg-[#171222] text-[#fff5f9] hover:border-[#ff4d94]"
                      : "btn-dolly-primary shadow-[0_14px_38px_-8px_rgba(255,46,136,0.85)]"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-5 w-5 text-emerald-300" />
                    <span>{copy.copiedConfirm}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4.5 w-4.5" />
                    <span>{copy.copyLinkBtn}</span>
                  </>
                )}
              </button>

              <p className="mt-2 truncate text-center font-mono text-[11px] text-[#ffb6d9]/75">
                {shareUrl}
              </p>
            </div>

            {allowDismiss && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="mt-4 w-full text-center text-xs font-medium text-[#9f8a96] hover:text-white"
              >
                {copy.backBtn}
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
