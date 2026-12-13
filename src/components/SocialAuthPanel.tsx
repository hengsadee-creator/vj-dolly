"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  LogOut,
  MessageCircle,
  QrCode,
  Send,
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

  const [waOpen, setWaOpen] = useState(false);
  const [waPhone, setWaPhone] = useState("");
  const [waOtpSent, setWaOtpSent] = useState(false);
  const [waCode, setWaCode] = useState("");
  const [waLoading, setWaLoading] = useState(false);
  const [waMessage, setWaMessage] = useState<string | null>(null);
  const [wxMessage, setWxMessage] = useState<string | null>(null);

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
  const hasBackend = !isStaticExport || Boolean(apiBase);

  const isThai = activeLang === "th";
  const isChinese = activeLang === "zh" || activeLang === "zh-TW";

  const handleSendWhatsAppOtp = async () => {
    const cleaned = waPhone.trim();
    if (!cleaned) return;

    setWaLoading(true);
    setWaMessage(null);

    if (!hasBackend) {
      setWaLoading(false);
      setWaMessage(
        isThai
          ? "Deploy ขึ้น Vercel + ใส่ WHATSAPP_ACCESS_TOKEN เพื่อส่งรหัส OTP เข้า WhatsApp จริง (หรือกดบันทึกเบอร์ไว้ชั่วคราว / เข้าแบบไม่ใช้บัญชีด้านล่างได้เลย)"
          : "Deploy to Vercel with WHATSAPP_ACCESS_TOKEN to send real WhatsApp OTPs (or continue as Guest below)."
      );
      return;
    }

    try {
      const res = await fetch(`${apiBase}/api/auth/whatsapp/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleaned, lang: activeLang }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        phone?: string;
      };
      if (res.ok && data.ok) {
        setWaOtpSent(true);
        setWaMessage(
          isThai
            ? `ส่งรหัส OTP 6 หลักไปที่ WhatsApp (${data.phone}) แล้ว!`
            : `6-digit OTP sent to WhatsApp (${data.phone})!`
        );
      } else {
        setWaMessage(data.error ?? "WhatsApp OTP is not configured yet.");
      }
    } catch {
      setWaMessage("Could not connect to WhatsApp verification API.");
    } finally {
      setWaLoading(false);
    }
  };

  const handleVerifyWhatsAppOtp = async () => {
    setWaLoading(true);
    setWaMessage(null);
    try {
      const res = await fetch(`${apiBase}/api/auth/whatsapp/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: waPhone.trim(),
          code: waCode.trim(),
          lang: activeLang,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: {
          mode: "whatsapp";
          name: string;
          phone?: string;
          signedInAt: string;
        };
      };

      if (res.ok && data.ok && data.user) {
        setAuthenticatedUser(data.user);
        onCompleteAuth();
      } else {
        setWaMessage(data.error ?? "Invalid OTP code.");
      }
    } catch {
      setWaMessage("Verification failed. Please try again.");
    } finally {
      setWaLoading(false);
    }
  };

  const handleWeChatClick = () => {
    setWxMessage(null);
    if (hasBackend && providers.wechat) {
      const link = document.createElement("a");
      link.href = `${apiBase}/api/auth/wechat?lang=${encodeURIComponent(
        activeLang
      )}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }
    setWxMessage(
      isChinese
        ? "请在 Vercel 环境变量中配置 WECHAT_APP_ID 与 WECHAT_APP_SECRET 即可启用微信扫码/一键登录，现在可先点击下方免登录进入。"
        : isThai
          ? "ใส่ WECHAT_APP_ID และ WECHAT_APP_SECRET บน Vercel เพื่อเปิดล็อกอิน WeChat QR / แอปจริง (ตอนนี้สามารถกดเข้าใช้งานแบบไม่ใช้บัญชีด้านล่างได้ทันที)"
          : "Configure WECHAT_APP_ID & WECHAT_APP_SECRET on Vercel to enable live WeChat OAuth QR login (you can enter as Guest below right now)."
    );
  };

  if (user && user.mode !== "guest") {
    const providerLabel =
      user.mode === "google"
        ? "Google (Gmail)"
        : user.mode === "whatsapp"
          ? "WhatsApp"
          : "WeChat (微信)";

    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/12 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ff4d94]/25 text-sm font-bold text-[#ffd6e9]">
            <CheckCircle2 className="h-5 w-5 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-300">
              {providerLabel} Connected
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

  return (
    <div className="space-y-2.5">
      {/* 1. Google / Gmail Login */}
      <GoogleSignInButton onSuccess={onCompleteAuth} />

      {/* 2. WhatsApp OTP Login & Alert Connect */}
      <div className="overflow-hidden rounded-2xl border border-[#25D366]/35 bg-[#25D366]/8 transition-colors">
        <button
          id="auth-whatsapp-toggle-btn"
          type="button"
          onClick={() => setWaOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#25D366]/14"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/22 text-[#4ade80]">
              <MessageCircle className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#fff5f9] sm:text-sm">
                {isThai
                  ? "เข้าสู่ระบบ & รับแจ้งเตือนทาง WhatsApp"
                  : isChinese
                    ? "使用 WhatsApp 验证码登录并接收直播提醒"
                    : "Continue with WhatsApp (OTP + LIVE Alerts)"}
              </p>
              <p className="text-[11px] text-[#b4c9bc]">
                {providers.whatsapp
                  ? "Live OTP Ready"
                  : isThai
                    ? "ยืนยันเบอร์ด้วย OTP เพื่อรับแจ้งเตือนไลฟ์เข้าแชท"
                    : "Verify phone number for direct WhatsApp LIVE pings"}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#25D366]/20 px-2.5 py-0.5 text-[10px] font-semibold text-[#86efac]">
            WhatsApp
          </span>
        </button>

        {waOpen && (
          <div className="border-t border-[#25D366]/20 bg-[#0f1412]/75 p-3.5">
            {!waOtpSent ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="whatsapp-phone-input"
                  type="tel"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  placeholder="+66 81 234 5678"
                  className="flex-1 rounded-xl border border-[#25D366]/30 bg-[#0b0d0c] px-3.5 py-2.5 text-xs text-white placeholder-[#788a7f] focus:border-[#25D366] focus:outline-none"
                />
                <button
                  id="whatsapp-send-otp-btn"
                  type="button"
                  disabled={waLoading || !waPhone.trim()}
                  onClick={() => void handleSendWhatsAppOtp()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-bold text-[#052e16] transition-all hover:brightness-110 disabled:opacity-50"
                >
                  {waLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>{isThai ? "ส่งรหัส OTP" : "Send OTP"}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="whatsapp-otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={waCode}
                  onChange={(e) => setWaCode(e.target.value)}
                  placeholder="123456"
                  className="flex-1 rounded-xl border border-[#25D366]/40 bg-[#0b0d0c] px-3.5 py-2.5 text-center font-mono text-sm tracking-[0.35em] text-white focus:border-[#25D366] focus:outline-none"
                />
                <button
                  id="whatsapp-verify-otp-btn"
                  type="button"
                  disabled={waLoading || waCode.trim().length < 6}
                  onClick={() => void handleVerifyWhatsAppOtp()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-bold text-[#052e16] disabled:opacity-50"
                >
                  {waLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isThai ? "ยืนยัน OTP" : "Verify OTP"}</span>
                </button>
              </div>
            )}

            {waMessage && (
              <p className="mt-2 text-[11px] leading-relaxed text-[#bbf7d0]">
                {waMessage}
              </p>
            )}
          </div>
        )}
      </div>

      {/* 3. WeChat (微信) OAuth 2.0 Login & Alert Connect */}
      <div className="overflow-hidden rounded-2xl border border-[#07C160]/35 bg-[#07C160]/8">
        <button
          id="auth-wechat-btn"
          type="button"
          onClick={handleWeChatClick}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#07C160]/14"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#07C160]/22 text-[#34d399]">
              <QrCode className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#fff5f9] sm:text-sm">
                {isChinese
                  ? "微信一键登录 / 扫码登录 (WeChat)"
                  : isThai
                    ? "เข้าสู่ระบบด้วย WeChat (微信 QR / แอป)"
                    : "Continue with WeChat (微信 OAuth)"}
              </p>
              <p className="text-[11px] text-[#b4c9be]">
                {providers.wechat
                  ? "WeChat OAuth Ready"
                  : isChinese
                    ? "绑定微信以接收 Dolly 与 @TOP-1919 开播提醒"
                    : isThai
                      ? "รองรับแฟนคลับจีน/ไต้หวัน/ทั่วโลก พร้อมแจ้งเตือนไลฟ์"
                      : "QR scan on desktop or 1-tap inside WeChat app"}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#07C160]/20 px-2.5 py-0.5 text-[10px] font-semibold text-[#6ee7b7]">
            微信
          </span>
        </button>

        {wxMessage && (
          <p className="border-t border-[#07C160]/20 bg-[#0c1410]/80 px-4 py-2.5 text-[11px] leading-relaxed text-[#a7f3d0]">
            {wxMessage}
          </p>
        )}
      </div>

      {/* 4. Instant 1-Tap Guest Mode ("Continue without account") */}
      <button
        id="gate-continue-guest-btn"
        type="button"
        onClick={() => {
          continueAsGuest();
          onCompleteAuth();
        }}
        className="flex w-full items-center justify-center gap-2 rounded-full border border-[#ffb6d9]/26 bg-[#17121f]/90 px-5 py-3 text-xs font-semibold text-[#fff5f9] transition-all hover:border-[#ff4d94]/60 hover:bg-[#ff4d94]/14 sm:text-sm"
      >
        <UserCheck className="h-4 w-4 text-[#ffb6d9]" />
        <span>{onboarding.guestContinueBtn}</span>
      </button>
      <p className="text-center text-[11px] text-[#9b8693]">
        {onboarding.guestHint}
      </p>
    </div>
  );
}
