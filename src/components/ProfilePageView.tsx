"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  Save,
  ShieldCheck,
  UserRound,
  Video,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import { compressAvatarFile } from "@/lib/client-translate";

export function ProfilePageView() {
  const { user, effectiveFanId, updateProfile } = useAuth();
  const { lang, currentOption } = useLanguage();
  const ui = getPortalUiCopy(lang);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [nameInput, setNameInput] = useState(user?.name ?? "Dolly's Fan");
  const [bioInput, setBioInput] = useState(user?.bio ?? "");
  const [savedNotice, setSavedNotice] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleAvatarChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressAvatarFile(file);
      updateProfile({ picture: dataUrl });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } catch {
      setUploadError("Please choose a valid JPG or PNG image.");
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: nameInput.trim() || "Dolly's Fan",
      bio: bioInput.trim(),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-28 pb-10 sm:px-6 sm:pt-36">
      <div className="glass-dolly rounded-[32px] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ff4d94] uppercase">
              {ui.profileEyebrow}
            </p>
            <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[#fff5f9]">
              {ui.profileTitle}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{ui.profileGuestBadge}</span>
          </span>
        </div>

        {/* Avatar Upload Zone */}
        <div className="mt-7 flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative">
            <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-[#ff4d94]/70 bg-[#171220] shadow-[0_0_28px_-8px_rgba(255,77,148,0.75)]">
              {user?.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.picture}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound className="h-10 w-10 text-[#ffb6d9]" />
              )}
            </div>
            <button
              id="profile-upload-avatar-btn"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -right-1 -bottom-1 flex h-9 w-9 items-center justify-center rounded-full border border-[#ffd6e9]/40 bg-[#ff4d94] text-white shadow-lg transition-transform hover:scale-105"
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

          <div className="text-center sm:text-left">
            <p className="text-base font-bold text-[#fff5f9]">
              {user?.name ?? "Dolly's Fan"}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#9b8693]">
              ID: {effectiveFanId} • {currentOption.flag}{" "}
              {currentOption.nativeName}
            </p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-2 sm:justify-start">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-full border border-[#ffb6d9]/25 bg-[#16121f] px-3.5 py-1.5 text-xs font-semibold text-[#ffd6e9] hover:border-[#ff4d94]"
              >
                {ui.profileUploadPhoto}
              </button>
            </div>
            {uploadError && (
              <p className="mt-2 text-xs text-amber-300">{uploadError}</p>
            )}
          </div>
        </div>

        {/* Editable Display Name & Bio Form */}
        <form onSubmit={handleSaveProfile} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="profile-name-input"
              className="block text-xs font-semibold tracking-wider text-[#ffb6d9] uppercase"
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
              className="mt-1.5 w-full rounded-2xl border border-[#ffb6d9]/20 bg-[#120f18] px-4 py-3 text-sm text-white placeholder-[#7d6a76] focus:border-[#ff4d94] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-bio-input"
              className="block text-xs font-semibold tracking-wider text-[#ffb6d9] uppercase"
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
              className="mt-1.5 w-full resize-none rounded-2xl border border-[#ffb6d9]/20 bg-[#120f18] px-4 py-3 text-sm text-white placeholder-[#7d6a76] focus:border-[#ff4d94] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              id="profile-save-btn"
              type="submit"
              className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
            >
              <Save className="h-4 w-4" />
              <span>{ui.profileSaveBtn}</span>
            </button>

            <Link
              href="/call"
              className="inline-flex items-center gap-2 rounded-full border border-[#ff4d94]/45 bg-[#ff4d94]/14 px-5 py-3 text-sm font-semibold text-[#ffd6e9] hover:bg-[#ff4d94] hover:text-white"
            >
              <Video className="h-4 w-4" />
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

        <p className="mt-6 rounded-2xl border border-[#ffb6d9]/14 bg-[#120f18]/80 px-4 py-3 text-xs text-[#b6a3ae]">
          🔒 {ui.profilePrivacyNote}
        </p>
      </div>
    </div>
  );
}
