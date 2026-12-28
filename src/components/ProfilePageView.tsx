"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  Heart,
  Save,
  ShieldCheck,
  Sparkles,
  UserRound,
  Video,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import { compressAvatarFile } from "@/lib/client-translate";

const CUTE_PRESET_AVATARS: Array<{
  id: string;
  emoji: string;
  labelTh: string;
  labelEn: string;
  bg1: string;
  bg2: string;
}> = [
  { id: "rose", emoji: "🌹", labelTh: "กุหลาบ", labelEn: "Rose", bg1: "#ff85b3", bg2: "#d44274" },
  { id: "ribbon", emoji: "🎀", labelTh: "โบว์หวาน", labelEn: "Ribbon", bg1: "#f9a8d4", bg2: "#e85d8a" },
  { id: "bear", emoji: "🧸", labelTh: "น้องหมี", labelEn: "Teddy", bg1: "#f6c992", bg2: "#c98b59" },
  { id: "butterfly", emoji: "🦋", labelTh: "ผีเสื้อ", labelEn: "Butterfly", bg1: "#c4b5fd", bg2: "#8b5cf6" },
  { id: "berry", emoji: "🍓", labelTh: "สตรอว์เบอร์รี", labelEn: "Berry", bg1: "#fda4af", bg2: "#e11d48" },
  { id: "crown", emoji: "👑", labelTh: "มงกุฎ VIP", labelEn: "Crown", bg1: "#fde68a", bg2: "#d99b43" },
];

function buildCuteAvatarDataUrl(emoji: string, bg1: string, bg2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="256" height="256" rx="128" fill="url(#g)"/><circle cx="64" cy="58" r="10" fill="rgba(255,255,255,0.35)"/><circle cx="198" cy="186" r="7" fill="rgba(255,255,255,0.28)"/><text x="128" y="156" font-size="112" text-anchor="middle">${emoji}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function ProfilePageView() {
  const { user, effectiveFanId, updateProfile } = useAuth();
  const { lang, currentOption } = useLanguage();
  const ui = getPortalUiCopy(lang);
  const isThai = lang === "th";

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [nameInput, setNameInput] = useState(user?.name ?? "Dolly's Fan");
  const [bioInput, setBioInput] = useState(user?.bio ?? "");
  const [savedNotice, setSavedNotice] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const flashSaved = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleAvatarChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressAvatarFile(file);
      updateProfile({ picture: dataUrl });
      flashSaved();
    } catch {
      setUploadError(
        isThai
          ? "กรุณาเลือกไฟล์รูปภาพ JPG หรือ PNG"
          : "Please choose a valid JPG or PNG image."
      );
    }
  };

  const handleSelectCutePreset = (preset: (typeof CUTE_PRESET_AVATARS)[number]) => {
    setUploadError(null);
    updateProfile({
      picture: buildCuteAvatarDataUrl(preset.emoji, preset.bg1, preset.bg2),
    });
    flashSaved();
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: nameInput.trim() || "Dolly's Fan",
      bio: bioInput.trim(),
    });
    flashSaved();
  };

  const displayName = nameInput.trim() || user?.name || "Dolly's Fan";

  return (
    <div className="page-safe-top mx-auto w-full max-w-3xl px-4 pb-12 sm:px-6">
      {/* Cute Cozy Fan Membership Card Preview */}
      <div className="editorial-card relative overflow-hidden rounded-[28px] p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full opacity-25 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(232,93,138,0.8) 0%, rgba(217,166,121,0.35) 55%, transparent 75%)",
          }}
        />

        {/* Top Cute Dolly Companion Header */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#f3c4d5]/70 shadow-[0_6px_20px_-4px_rgba(232,93,138,0.5)]">
              <Image
                src={PROFILE_CONFIG.heroAssets.avatar}
                alt={PROFILE_CONFIG.stageName}
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div>
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.2em] text-[#f3c4d5] uppercase">
                <Sparkles className="h-3 w-3 text-[#d9a679]" />
                <span>{isThai ? "บัตรแฟนคลับดอลลี่" : "DOLLY FAN CARD"}</span>
              </p>
              <h1 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#faf6f8] sm:text-2xl">
                {ui.profileTitle}
              </h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/28 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{ui.profileGuestBadge}</span>
          </span>
        </div>

        {/* Interactive Avatar & Identity Preview */}
        <div className="relative mt-6 flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative shrink-0">
            <div className="relative flex h-26 w-26 items-center justify-center overflow-hidden rounded-full border-[3px] border-[#f3c4d5]/75 bg-gradient-to-br from-[#e85d8a]/25 to-[#181320] shadow-[0_12px_34px_-10px_rgba(232,93,138,0.6)]">
              {user?.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.picture}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound className="h-11 w-11 text-[#f3c4d5]" />
              )}
            </div>
            <button
              id="profile-upload-avatar-btn"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute right-0 bottom-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#09080c] bg-[#e85d8a] text-white shadow-lg transition-transform hover:scale-105"
              title={ui.profileUploadPhoto}
            >
              <Camera className="h-4 w-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleAvatarChange(e)}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <p className="truncate text-lg font-bold text-[#faf6f8]">
                {displayName}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e85d8a]/18 px-2.5 py-0.5 text-[10px] font-semibold text-[#f3c4d5]">
                <Heart className="h-2.5 w-2.5 fill-current" />
                <span>{isThai ? "แฟนคลับดอลลี่" : "Dolly's Fan"}</span>
              </span>
            </div>

            {bioInput.trim() && (
              <p className="mt-1 line-clamp-2 text-xs text-[#cfc4ca]">
                “{bioInput.trim()}”
              </p>
            )}

            <p className="mt-1.5 font-mono text-[11px] text-[#9b8f96]">
              ID: {effectiveFanId} · {currentOption.flag}{" "}
              {currentOption.nativeName}
            </p>

            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full border border-white/14 bg-white/[0.05] px-4 py-1.5 text-xs font-semibold text-[#faf6f8] transition-colors hover:border-[#e85d8a]"
              >
                📷 {ui.profileUploadPhoto}
              </button>
            </div>

            {uploadError && (
              <p className="mt-2 text-xs text-amber-300">{uploadError}</p>
            )}
          </div>
        </div>

        {/* 1-Tap Cute Avatar Picker */}
        <div className="relative mt-6 rounded-2xl border border-white/8 bg-white/[0.025] p-4">
          <p className="text-[11px] font-semibold text-[#f3c4d5]">
            ✨ {isThai ? "เลือกไอคอนโปรไฟล์น่ารักๆ ใน 1 แตะ" : "Pick a Cute Avatar in 1 Tap"}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {CUTE_PRESET_AVATARS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectCutePreset(preset)}
                className="flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-[#120f17] px-2 py-2.5 text-xs transition-all hover:scale-[1.03] hover:border-[#f3c4d5]/55"
              >
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-full text-xl shadow-sm"
                  style={{
                    background: `linear-gradient(135deg, ${preset.bg1}, ${preset.bg2})`,
                  }}
                >
                  {preset.emoji}
                </span>
                <span className="truncate text-[10px] font-medium text-[#cfc4ca]">
                  {isThai ? preset.labelTh : preset.labelEn}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Editable Display Name & Bio Form */}
        <form onSubmit={handleSaveProfile} className="relative mt-6 space-y-4">
          <div>
            <label
              htmlFor="profile-name-input"
              className="block text-xs font-semibold tracking-wider text-[#d9a679] uppercase"
            >
              {ui.profileNameLabel}
            </label>
            <input
              id="profile-name-input"
              type="text"
              maxLength={48}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={ui.profileNamePlaceholder}
              className="mt-1.5 w-full rounded-2xl border border-white/12 bg-[#120f17] px-4 py-3 text-sm text-white placeholder-[#7d7179] focus:border-[#e85d8a] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-bio-input"
              className="block text-xs font-semibold tracking-wider text-[#d9a679] uppercase"
            >
              {ui.profileBioLabel}
            </label>
            <textarea
              id="profile-bio-input"
              rows={2}
              maxLength={160}
              value={bioInput}
              onChange={(e) => setBioInput(e.target.value)}
              placeholder={ui.profileBioPlaceholder}
              className="mt-1.5 w-full resize-none rounded-2xl border border-white/12 bg-[#120f17] px-4 py-3 text-sm text-white placeholder-[#7d7179] focus:border-[#e85d8a] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              id="profile-save-btn"
              type="submit"
              className="btn-dolly-primary inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
            >
              <Save className="h-4 w-4" />
              <span>{ui.profileSaveBtn}</span>
            </button>

            <Link
              href="/call"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/14 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-[#faf6f8] transition-colors hover:border-[#e85d8a] hover:bg-[#e85d8a]/15"
            >
              <Video className="h-4 w-4 text-[#e85d8a]" />
              <span>{ui.profileGoVideoCall}</span>
            </Link>
          </div>

          {savedNotice && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>{ui.profileSavedOk}</span>
            </p>
          )}
        </form>

        <p className="relative mt-6 rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3 text-xs text-[#9b8f96]">
          🔒 {ui.profilePrivacyNote}
        </p>
      </div>
    </div>
  );
}
