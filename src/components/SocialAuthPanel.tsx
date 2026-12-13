"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  QrCode,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import type { SupportedLang } from "@/i18n/types";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface SocialAuthPanelProps {
  activeLang: SupportedLang;
  onCompleteAuth: () => void;
}

type ProviderTab = "google" | "whatsapp" | "wechat";

export function SocialAuthPanel({
  activeLang,
  onCompleteAuth,
}: SocialAuthPanelProps) {
  const {
    user,
    providers,
    setAuthenticatedUser,
    continueAsGuest,
    signOut,
  } = useAuth();
  const { onboarding } = useLanguage();

  const [providerTab, setProviderTab] = useState<ProviderTab>("google");
  const [authAction, setAuthAction] = useState<"register" | "login">("register");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isThai = activeLang === "th";
  const isChinese = activeLang === "zh" || activeLang === "zh-TW";

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(`${apiBase}/api/auth/account`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authAction,
          provider: providerTab,
          identifier: identifier.trim(),
          password,
          name: displayName.trim() || undefined,
          lang: activeLang,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: {
          fanId: string;
          mode: "google" | "whatsapp" | "wechat";
          name: string;
          bio?: string;
          email?: string;
          phone?: string;
          wechatOpenId?: string;
          picture?: string;
          signedInAt: string;
        };
      };

      if (res.ok && data.ok && data.user) {
        setAuthenticatedUser(data.user);
        setSuccessMsg(
          isThai
            ? `ยินดีต้อนรับ ${data.user.name} เข้าสู่ระบบสำเร็จแล้ว!`
            : isChinese
              ? `欢迎 ${data.user.name}，登录成功！`
              : `Welcome ${data.user.name}! Signed in successfully.`
        );
        setPassword("");
        onCompleteAuth();
      } else {
        setErrorMsg(
          data.error ??
            (isThai
              ? "ไม่สามารถเข้าสู่ระบบได้ กรุณาตรวจสอบข้อมูลอีกครั้ง"
              : "Could not sign in. Please check your details.")
        );
      }
    } catch {
      setErrorMsg(
        isThai
          ? "เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"
          : "Network error. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (user && user.mode !== "guest") {
    const providerLabel =
      user.mode === "google"
        ? "Gmail"
        : user.mode === "whatsapp"
          ? "WhatsApp"
          : "WeChat";

    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-4">
        <div className="flex min-w-0 items-center gap-3">
          {user.picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.picture}
              alt={user.name}
              className="h-11 w-11 shrink-0 rounded-full border border-emerald-400/40 object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-emerald-300">
              {providerLabel} • {isThai ? "เชื่อมต่อแล้ว" : "Connected"}
            </p>
            <p className="truncate text-sm font-bold text-[#fff5f9]">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-[#c7b3be]">
              {user.email ?? user.phone ?? user.wechatOpenId}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#ffb6d9]/22 px-3 py-1.5 text-[11px] text-[#e5d2dc] hover:border-[#ff4d94]"
        >
          <LogOut className="h-3 w-3" />
          <span>{onboarding.signOutBtn}</span>
        </button>
      </div>
    );
  }

  const identifierConfig =
    providerTab === "google"
      ? {
          type: "email" as const,
          label: isThai ? "อีเมล Gmail" : isChinese ? "Gmail 邮箱" : "Gmail / Email",
          placeholder: "yourname@gmail.com",
        }
      : providerTab === "whatsapp"
        ? {
            type: "tel" as const,
            label: isThai
              ? "เบอร์โทรศัพท์ WhatsApp"
              : isChinese
                ? "WhatsApp 手机号"
                : "WhatsApp Number",
            placeholder: "+66 81 234 5678",
          }
        : {
            type: "text" as const,
            label: isThai
              ? "ไอดี WeChat (WeChat ID)"
              : isChinese
                ? "微信号 (WeChat ID)"
                : "WeChat ID",
            placeholder: "wxid_yourname",
          };

  return (
    <div className="space-y-3">
      {/* Channel Selector Tabs: Gmail | WhatsApp | WeChat */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#ffb6d9]/14 bg-[#0d0a12]/90 p-1">
        <button
          id="auth-tab-gmail"
          type="button"
          onClick={() => {
            setProviderTab("google");
            setErrorMsg(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
            providerTab === "google"
              ? "bg-[#ff4d94] text-white shadow-[0_6px_18px_-6px_rgba(255,77,148,0.85)]"
              : "text-[#bfa8b5] hover:text-white"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          <span>Gmail</span>
        </button>

        <button
          id="auth-tab-whatsapp"
          type="button"
          onClick={() => {
            setProviderTab("whatsapp");
            setErrorMsg(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
            providerTab === "whatsapp"
              ? "bg-[#25D366] text-[#052e16] shadow-[0_6px_18px_-6px_rgba(37,211,102,0.75)]"
              : "text-[#bfa8b5] hover:text-white"
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>WhatsApp</span>
        </button>

        <button
          id="auth-tab-wechat"
          type="button"
          onClick={() => {
            setProviderTab("wechat");
            setErrorMsg(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
            providerTab === "wechat"
              ? "bg-[#07C160] text-[#052e16] shadow-[0_6px_18px_-6px_rgba(7,193,96,0.75)]"
              : "text-[#bfa8b5] hover:text-white"
          }`}
        >
          <QrCode className="h-3.5 w-3.5" />
          <span>WeChat</span>
        </button>
      </div>

      {/* Real Google Account OAuth 2.0 Redirect Button (Official accounts.google.com Picker) */}
      {providerTab === "google" && providers.googleOAuth && (
        <a
          id="auth-real-google-oauth-btn"
          href={`${apiBase}/api/auth/google/login?lang=${encodeURIComponent(
            activeLang
          )}&next=/profile`}
          className="flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#1f1f1f] shadow-[0_10px_28px_-10px_rgba(255,255,255,0.55)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
        >
          <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          <span>
            {isThai
              ? "ดำเนินการต่อด้วยบัญชี Google จริง"
              : isChinese
                ? "使用真实 Google 账号一键登录"
                : "Continue with Google Account"}
          </span>
        </a>
      )}

      {/* Optional 1-Tap Google GIS Button (shown when public client ID is configured without redirect secret) */}
      {providerTab === "google" && providers.google && !providers.googleOAuth && (
        <div className="pb-1">
          <GoogleSignInButton onSuccess={onCompleteAuth} />
        </div>
      )}

      {/* Real Cloud-Synced Login / Sign Up Form */}
      <form
        onSubmit={(e) => void handleAccountSubmit(e)}
        className="space-y-3 rounded-2xl border border-[#ffb6d9]/16 bg-[#130e19]/85 p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#ffd6e9]">
            {authAction === "register"
              ? isThai
                ? "สมัคร & เข้าสู่ระบบทันที"
                : isChinese
                  ? "快速注册 / 登录"
                  : "Create Fan Account"
              : isThai
                ? "เข้าสู่ระบบบัญชีเดิม"
                : isChinese
                  ? "账号登录"
                  : "Sign In to Account"}
          </span>

          <div className="flex rounded-full border border-[#ffb6d9]/15 bg-[#0b0910] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => {
                setAuthAction("register");
                setErrorMsg(null);
              }}
              className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                authAction === "register"
                  ? "bg-[#ff4d94]/25 text-[#ffd6e9]"
                  : "text-[#9c8693]"
              }`}
            >
              {isThai ? "สมัครใหม่" : "Sign Up"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthAction("login");
                setErrorMsg(null);
              }}
              className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                authAction === "login"
                  ? "bg-[#ff4d94]/25 text-[#ffd6e9]"
                  : "text-[#9c8693]"
              }`}
            >
              {isThai ? "เข้าสู่ระบบ" : "Sign In"}
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#cbb5c2]">
              {identifierConfig.label}
            </label>
            <input
              id="auth-identifier-input"
              type={identifierConfig.type}
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={identifierConfig.placeholder}
              className="w-full rounded-xl border border-[#ffb6d9]/20 bg-[#0b0910] px-3.5 py-2.5 text-sm text-[#fff5f9] placeholder-[#7d6975] focus:border-[#ff4d94] focus:outline-none"
            />
          </div>

          {authAction === "register" && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#cbb5c2]">
                {isThai ? "ชื่อเล่นของคุณ (แสดงในแชทกับ Dolly)" : "Display Nickname"}
              </label>
              <input
                id="auth-nickname-input"
                type="text"
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isThai ? "เช่น Mint, Ken, หรือชื่อที่ชอบ" : "Your fan name"}
                className="w-full rounded-xl border border-[#ffb6d9]/20 bg-[#0b0910] px-3.5 py-2.5 text-sm text-[#fff5f9] placeholder-[#7d6975] focus:border-[#ff4d94] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#cbb5c2]">
              {isThai ? "รหัสผ่าน (4 ตัวขึ้นไป)" : "Password (min 4 chars)"}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9b8593]" />
              <input
                id="auth-password-input"
                type={showPassword ? "text" : "password"}
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#ffb6d9]/20 bg-[#0b0910] py-2.5 pl-9 pr-10 text-sm text-[#fff5f9] placeholder-[#7d6975] focus:border-[#ff4d94] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9b8593] hover:text-white"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </p>
        )}
        {successMsg && (
          <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3 py-2 text-xs text-emerald-200">
            {successMsg}
          </p>
        )}

        <button
          id="auth-submit-btn"
          type="submit"
          disabled={loading || !identifier.trim() || password.length < 4}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff2e88] to-[#ff4d94] px-5 py-3 text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(255,46,136,0.8)] transition-all hover:brightness-110 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span>
            {authAction === "register"
              ? isThai
                ? "เริ่มใช้งานด้วยบัญชีนี้"
                : "Create Account & Enter"
              : isThai
                ? "เข้าสู่ระบบ"
                : "Sign In"}
          </span>
        </button>
      </form>

      {/* Instant 1-Tap Guest Mode */}
      <button
        id="gate-continue-guest-btn"
        type="button"
        onClick={() => {
          continueAsGuest();
          onCompleteAuth();
        }}
        className="flex w-full items-center justify-center gap-2 rounded-full border border-[#ffb6d9]/22 bg-transparent px-5 py-2.5 text-xs font-medium text-[#d8c3cf] transition-all hover:border-[#ff4d94]/50 hover:bg-[#ff4d94]/10 hover:text-white"
      >
        <UserCheck className="h-3.5 w-3.5 text-[#ffb6d9]" />
        <span>{onboarding.guestContinueBtn}</span>
      </button>
    </div>
  );
}
