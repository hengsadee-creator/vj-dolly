"use client";

import { CameraOff, Lock, RefreshCw, RotateCcw, ShieldAlert } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { getInAppBrowserCopy } from "@/i18n/inAppBrowserCopy";

export type MediaCheckIssue = "unsupported" | "denied" | null;

/**
 * Checks whether browser supports getUserMedia and whether camera/microphone
 * permissions were previously denied via the Permissions API.
 */
export async function checkPreCallMediaCompatibility(): Promise<MediaCheckIssue> {
  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== "function"
  ) {
    return "unsupported";
  }

  try {
    if (navigator.permissions?.query) {
      const [cam, mic] = await Promise.allSettled([
        navigator.permissions.query({ name: "camera" as PermissionName }),
        navigator.permissions.query({ name: "microphone" as PermissionName }),
      ]);

      const camDenied =
        cam.status === "fulfilled" && cam.value.state === "denied";
      const micDenied =
        mic.status === "fulfilled" && mic.value.state === "denied";

      if (camDenied || micDenied) {
        return "denied";
      }
    }
  } catch {
    // Safari doesn't support permissions.query("camera"); getUserMedia prompt handles it cleanly.
  }

  return null;
}

interface MediaPermissionGuideCardProps {
  issue: Exclude<MediaCheckIssue, null>;
  onRetry: () => void;
  onDismiss?: () => void;
}

export function MediaPermissionGuideCard({
  issue,
  onRetry,
  onDismiss,
}: MediaPermissionGuideCardProps) {
  const { lang } = useLanguage();
  const copy = getInAppBrowserCopy(lang);
  const isDenied = issue === "denied";

  return (
    <div
      id="media-permission-guide-card"
      className="rounded-[28px] border border-amber-400/45 bg-[#18111e]/95 p-5 text-left shadow-[0_20px_50px_-15px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-6"
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
          {isDenied ? (
            <CameraOff className="h-5 w-5" />
          ) : (
            <ShieldAlert className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#fff5f9] sm:text-lg">
            {isDenied ? copy.permDeniedTitle : copy.permUnsupportedTitle}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#d4c1cc]">
            {isDenied ? copy.permDeniedDesc : copy.permUnsupportedDesc}
          </p>
        </div>
      </div>

      {/* Visual Address Bar Mockup & 3-Step Fix for Denied Permissions */}
      {isDenied && (
        <div className="mt-4 space-y-3 rounded-2xl border border-[#ffb6d9]/16 bg-[#100c16] p-4">
          {/* Illustrated Browser Address Bar Hint */}
          <div className="flex items-center gap-2 rounded-xl border border-[#ffb6d9]/22 bg-[#1a1424] px-3 py-2 text-xs text-[#ffd6e9]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#ff4d94]/25 text-[#ff7bb6] ring-2 ring-[#ff4d94]/60">
              <Lock className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-mono text-[11px] text-white/80">
              vj-dolly.vercel.app/call
            </span>
            <span className="ml-auto rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              Allow
            </span>
          </div>

          <ol className="space-y-2 text-xs leading-relaxed text-[#ecdce5]">
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff4d94]/22 text-[10px] font-extrabold text-[#ff7bb6]">
                1
              </span>
              <span>{copy.permStep1}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff4d94]/22 text-[10px] font-extrabold text-[#ff7bb6]">
                2
              </span>
              <span>{copy.permStep2}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff4d94]/22 text-[10px] font-extrabold text-[#ff7bb6]">
                3
              </span>
              <span>{copy.permStep3}</span>
            </li>
          </ol>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          id="media-perm-retry-btn"
          type="button"
          onClick={onRetry}
          className="btn-dolly-primary inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-extrabold"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{copy.permRetryBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#ffb6d9]/25 bg-[#15111d] px-4 py-3 text-xs font-semibold text-[#ffd6e9] hover:border-[#ff4d94] hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{copy.permReloadBtn}</span>
        </button>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="w-full pt-1 text-center text-[11px] text-[#9e8a96] hover:text-white"
          >
            {copy.backBtn}
          </button>
        )}
      </div>
    </div>
  );
}
