"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Download,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  PhoneIncoming,
  Radio,
  RefreshCw,
  Send,
  Settings2,
  Shield,
  Smartphone,
  Users,
  Video,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import type { PrivateFanThread } from "@/lib/chat-store";
import {
  DEFAULT_ALERT_PREFS,
  detectDevicePlatform,
  isNotificationSupported,
  isStandalonePwa,
  sendCustomServerTestPush,
  subscribeToBackgroundWebPush,
} from "@/lib/pwa";
import { BeautyVideoCallStudio } from "./BeautyVideoCallStudio";

const ADMIN_PIN_STORAGE = "vj_dolly_admin_pin_session";

type LiveOverrideMode = "auto" | "live_dolly" | "live_room" | "offline";

const ANNOUNCEMENT_LINK_PRESETS = [
  {
    label: "🔴 ไลฟ์ VJ Dolly",
    url: `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`,
  },
  {
    label: "✨ ไลฟ์ TOP-1919",
    url: `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`,
  },
  {
    label: "💬 หน้าแชทดอลลี่",
    url: "https://vj-dolly.vercel.app/chat",
  },
  {
    label: "🌐 หน้าแรกเว็บ",
    url: "https://vj-dolly.vercel.app",
  },
];

export function DollyAdminView() {
  const [pinInput, setPinInput] = useState("");
  const [activePin, setActivePin] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.sessionStorage.getItem(ADMIN_PIN_STORAGE);
    } catch {
      return null;
    }
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState<"inbox" | "settings">("inbox");

  const [threads, setThreads] = useState<PrivateFanThread[]>([]);
  const [downloads, setDownloads] = useState<number>(1248);
  const [selectedFanId, setSelectedFanId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [videoCallFan, setVideoCallFan] = useState<PrivateFanThread | null>(
    null
  );

  // Live Admin Settings state (persisted in Cloud DB)
  const [liveOverride, setLiveOverride] = useState<LiveOverrideMode>("auto");
  const [pushSubscribers, setPushSubscribers] = useState<number>(0);
  const [telegramSubscribers, setTelegramSubscribers] = useState<number>(0);
  const [telegramAdminBindings, setTelegramAdminBindings] = useState<number>(0);
  const [registeredUsers, setRegisteredUsers] = useState<number>(0);
  const [newPin, setNewPin] = useState("");
  const [savingSetting, setSavingSetting] = useState(false);
  const [broadcasting, setBroadcasting] = useState<
    "dolly" | "room" | "custom" | null
  >(null);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Custom Announcement Composer state
  const [announceTitle, setAnnounceTitle] = useState("💕 ประกาศจาก VJ Dolly");
  const [announceBody, setAnnounceBody] = useState("");
  const [announceUrl, setAnnounceUrl] = useState(
    `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`
  );

  // Admin Device Live Push Self-Test state
  const [testingPush, setTestingPush] = useState(false);
  const [thisDeviceSubscribed, setThisDeviceSubscribed] = useState(false);
  const [platform] = useState(() => detectDevicePlatform());
  const [isStandalone] = useState(() => isStandalonePwa());

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
  const hasBackend = !isStaticExport || Boolean(apiBase);

  const refreshThisDevicePushStatus = useCallback(async () => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager?.getSubscription();
      setThisDeviceSubscribed(Boolean(sub));
    } catch {
      setThisDeviceSubscribed(false);
    }
  }, []);

  const loadSettings = useCallback(
    async (pinToUse: string) => {
      if (!hasBackend) return;
      try {
        const res = await fetch(`${apiBase}/api/admin/settings`, {
          headers: { "x-dolly-admin-pin": pinToUse },
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          liveOverride?: LiveOverrideMode;
          pushSubscribers?: number;
          telegramSubscribers?: number;
          telegramAdminBindings?: number;
          registeredUsers?: number;
        };
        if (data.liveOverride) setLiveOverride(data.liveOverride);
        if (typeof data.pushSubscribers === "number") {
          setPushSubscribers(data.pushSubscribers);
        }
        if (typeof data.telegramSubscribers === "number") {
          setTelegramSubscribers(data.telegramSubscribers);
        }
        if (typeof data.telegramAdminBindings === "number") {
          setTelegramAdminBindings(data.telegramAdminBindings);
        }
        if (typeof data.registeredUsers === "number") {
          setRegisteredUsers(data.registeredUsers);
        }
      } catch {
        // Ignore transient network errors
      }
    },
    [apiBase, hasBackend]
  );

  const loadInbox = useCallback(
    async (pinToUse: string) => {
      if (!hasBackend) {
        setAuthError(
          "โหมด Admin Inbox แบบเรียลไทม์ต้องใช้งานบน Vercel / Server"
        );
        return true;
      }

      setLoading(true);
      try {
        const res = await fetch(`${apiBase}/api/admin/inbox`, {
          headers: { "x-dolly-admin-pin": pinToUse },
          cache: "no-store",
        });
        if (res.status === 401) {
          setAuthError("รหัส PIN ไม่ถูกต้อง (ค่าเริ่มต้นคือ 1919)");
          setActivePin(null);
          try {
            window.sessionStorage.removeItem(ADMIN_PIN_STORAGE);
          } catch {
            // Ignore
          }
          return false;
        }
        if (!res.ok) return false;
        const data = (await res.json()) as {
          downloads: number;
          threads: PrivateFanThread[];
        };
        setDownloads(data.downloads ?? 1248);
        setThreads(data.threads ?? []);
        setAuthError(null);
        return true;
      } catch {
        setAuthError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ Admin Inbox ได้");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [apiBase, hasBackend]
  );

  useEffect(() => {
    if (!activePin) return;
    const initId = window.setTimeout(() => {
      void loadInbox(activePin);
      void loadSettings(activePin);
      void refreshThisDevicePushStatus();
    }, 0);
    if (!hasBackend) return () => window.clearTimeout(initId);
    const id = window.setInterval(() => void loadInbox(activePin), 3500);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [activePin, hasBackend, loadInbox, loadSettings, refreshThisDevicePushStatus]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) return;
    const ok = await loadInbox(cleaned);
    if (ok) {
      setActivePin(cleaned);
      setPinInput("");
      try {
        window.sessionStorage.setItem(ADMIN_PIN_STORAGE, cleaned);
      } catch {
        // Ignore
      }
      void loadSettings(cleaned);
    }
  };

  const handleLockOut = () => {
    setActivePin(null);
    try {
      window.sessionStorage.removeItem(ADMIN_PIN_STORAGE);
    } catch {
      // Ignore
    }
  };

  // Register this Admin's phone/device & fire a REAL server Web Push immediately to verify delivery!
  const handleSelfTestPushOnThisDevice = async () => {
    if (!activePin) return;
    setTestingPush(true);
    setSettingsFeedback(null);

    try {
      if (!isNotificationSupported()) {
        setSettingsFeedback({
          type: "err",
          text:
            platform === "ios-safari" && !isStandalone
              ? "บน iPhone ต้องกดปุ่ม 'แชร์ → เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)' แล้วเปิดแอปจากไอคอนหน้าจอโฮมก่อนจึงจะรับแจ้งเตือน Push ได้ครับ"
              : "เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน Push (แนะนำเปิดผ่าน Chrome / Safari Home Screen)",
        });
        return;
      }

      const subRes = await subscribeToBackgroundWebPush({
        lang: "th",
        prefs: DEFAULT_ALERT_PREFS,
        fanId: "dolly_admin_device",
        userName: "VJ Dolly Admin Test",
      });

      if (subRes.permission !== "granted") {
        setSettingsFeedback({
          type: "err",
          text: "เบราว์เซอร์ยังไม่ได้รับอนุญาตให้แจ้งเตือน — กรุณากด 'อนุญาต (Allow)' ที่ตั้งค่าเว็บแล้วกดลองอีกครั้ง",
        });
        return;
      }

      if (!subRes.subscribedToServer) {
        setSettingsFeedback({
          type: "err",
          text: `ลงทะเบียน Push เข้าเซิร์ฟเวอร์ไม่สำเร็จ (${subRes.reason ?? "unknown"})`,
        });
        return;
      }

      setThisDeviceSubscribed(true);
      await loadSettings(activePin);

      const testRes = await sendCustomServerTestPush({
        title: "🔔 ทดสอบแจ้งเตือน VJ Dolly สำเร็จ! 💕",
        body: "ระบบแจ้งเตือนเบื้องหลังจากเซิร์ฟเวอร์ทำงานได้จริง 100% บนเครื่องนี้แล้ว!",
        url: "https://vj-dolly.vercel.app/admin",
      });

      if (testRes.ok) {
        setSettingsFeedback({
          type: "ok",
          text: "✅ ยิงแจ้งเตือนจริงจากเซิร์ฟเวอร์ Vercel เข้าเครื่องนี้สำเร็จแล้ว! ลองดูแถบแจ้งเตือนบนหน้าจอได้เลย (และเครื่องนี้ถูกบันทึกในระบบรับประกาศแล้ว)",
        });
      } else {
        setSettingsFeedback({
          type: "err",
          text: `ลงทะเบียนสำเร็จ แต่ส่งทดสอบติดปัญหา: ${testRes.error ?? "ลองใหม่อีกครั้ง"}`,
        });
      }
    } finally {
      setTestingPush(false);
    }
  };

  const handleUpdateLiveOverride = async (nextMode: LiveOverrideMode) => {
    if (!activePin || !hasBackend) return;
    setSavingSetting(true);
    setSettingsFeedback(null);
    try {
      const res = await fetch(`${apiBase}/api/admin/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify({ liveOverride: nextMode }),
      });
      if (res.ok) {
        setLiveOverride(nextMode);
        setSettingsFeedback({
          type: "ok",
          text: `อัปเดตสถานะ LIVE หน้าเว็บเป็น "${nextMode}" เรียบร้อยแล้ว!`,
        });
      }
    } finally {
      setSavingSetting(false);
    }
  };

  const handleBroadcastPush = async (channel: "dolly" | "room") => {
    if (!activePin || !hasBackend) return;
    setBroadcasting(channel);
    setSettingsFeedback(null);
    try {
      const res = await fetch(`${apiBase}/api/admin/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify({ broadcastChannel: channel }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          broadcastResult?: {
            sent?: number;
            failed?: number;
            telegramSent?: number;
            telegramTotal?: number;
          } | null;
        };
        const sent = data.broadcastResult?.sent ?? 0;
        const tgSent = data.broadcastResult?.telegramSent ?? 0;
        const totalDelivered = sent + tgSent;
        setSettingsFeedback({
          type: totalDelivered > 0 ? "ok" : "err",
          text:
            totalDelivered > 0
              ? `✅ ยิงแจ้งเตือน LIVE สำเร็จแล้ว! (Web Push: ${sent} เครื่อง • Telegram @Family_Dolly_bot: ${tgSent} คน)`
              : "ยังไม่มีผู้รับแจ้งเตือน — ลองกดเปิด @Family_Dolly_bot แล้วพิมพ์ /start หรือกดปุ่มทดสอบ Push ด้านบนก่อนครับ!",
        });
        void loadSettings(activePin);
      }
    } finally {
      setBroadcasting(null);
    }
  };

  const handleCustomAnnouncementBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePin || !hasBackend || !announceBody.trim()) return;
    setBroadcasting("custom");
    setSettingsFeedback(null);
    try {
      const res = await fetch(`${apiBase}/api/admin/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify({
          customBroadcast: {
            title: announceTitle.trim() || "💕 ประกาศจาก VJ Dolly",
            body: announceBody.trim(),
            url: announceUrl.trim() || "https://vj-dolly.vercel.app",
          },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          broadcastResult?: {
            sent?: number;
            failed?: number;
            total?: number;
            telegramSent?: number;
            telegramTotal?: number;
          } | null;
        };
        const sent = data.broadcastResult?.sent ?? 0;
        const tgSent = data.broadcastResult?.telegramSent ?? 0;
        const totalDelivered = sent + tgSent;
        setAnnounceBody("");
        setSettingsFeedback({
          type: totalDelivered > 0 ? "ok" : "err",
          text:
            totalDelivered > 0
              ? `📢 ยิงแจ้งเตือนประกาศสำเร็จแล้ว! (Telegram @Family_Dolly_bot: ${tgSent} คน • Web Push: ${sent} เครื่อง)`
              : "บันทึกประกาศแล้ว แต่ตอนนี้มีผู้รับ 0 คน — กดเปิด @Family_Dolly_bot พิมพ์ /start หรือกดทดสอบ Push ด้านบนก่อนแล้วลองส่งใหม่ได้เลยครับ!",
        });
        void loadSettings(activePin);
      }
    } finally {
      setBroadcasting(null);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPin.trim();
    if (!activePin || cleaned.length < 4 || !hasBackend) return;
    setSavingSetting(true);
    setSettingsFeedback(null);
    try {
      const res = await fetch(`${apiBase}/api/admin/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify({ newPin: cleaned }),
      });
      const data = (await res.json()) as { ok?: boolean; pinChanged?: boolean };
      if (res.ok && data.pinChanged) {
        setActivePin(cleaned);
        setNewPin("");
        try {
          window.sessionStorage.setItem(ADMIN_PIN_STORAGE, cleaned);
        } catch {
          // Ignore
        }
        setSettingsFeedback({
          type: "ok",
          text: "✅ เปลี่ยนรหัส PIN หลังบ้านใหม่เรียบร้อยแล้ว (บันทึกขึ้น Cloud DB แล้ว)",
        });
      }
    } finally {
      setSavingSetting(false);
    }
  };

  const incomingFanCallThread =
    threads.find(
      (t) =>
        t.callSession?.status === "ringing" &&
        t.callSession.initiatedBy !== "dolly"
    ) ?? null;

  const selectedThread =
    threads.find((t) => t.fan.fanId === selectedFanId) ?? threads[0] ?? null;

  const handleDollyReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePin || !selectedThread || !replyText.trim() || !hasBackend) return;
    setSending(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/inbox`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify({
          fanId: selectedThread.fan.fanId,
          text: replyText.trim(),
        }),
      });
      if (res.ok) {
        setReplyText("");
        await loadInbox(activePin);
      }
    } finally {
      setSending(false);
    }
  };

  const getFlag = (code: string) =>
    LANGUAGE_OPTIONS.find((l) => l.code === code)?.flag ?? "🌐";

  if (!activePin) {
    return (
      <div className="mx-auto flex min-h-[75dvh] max-w-md items-center justify-center px-4 pt-24">
        <form
          onSubmit={(e) => void handleUnlock(e)}
          className="glass-dolly w-full rounded-[32px] p-7 text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            VJ Dolly Admin Studio
          </h1>
          <p className="mt-1.5 text-xs text-[#b6a3ae]">
            พื้นที่สำหรับดอลลี่เท่านั้น — ตอบแชทแฟนคลับทุกภาษา, รับสายวิดีโอคอล, ยิงประกาศแจ้งเตือน และตั้งค่าหลังบ้าน
          </p>

          <input
            id="admin-pin-input"
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="ใส่รหัส PIN (ค่าเริ่มต้น: 1919)"
            className="mt-5 w-full rounded-2xl border border-[#ffb6d9]/22 bg-[#120f18] px-4 py-3 text-center font-mono text-base tracking-[0.28em] text-white focus:border-[#ff4d94] focus:outline-none"
          />

          {authError && (
            <p className="mt-2.5 text-xs text-amber-300">{authError}</p>
          )}

          <button
            id="admin-unlock-btn"
            type="submit"
            disabled={loading}
            className="btn-dolly-primary mt-4 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>เข้าสู่หน้า Admin ดอลลี่</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-22 pb-10 sm:px-6 sm:pt-26">
      {/* Global Pulsing Incoming Video Call Alert (Visible on EVERY Admin Tab!) */}
      {incomingFanCallThread && !videoCallFan && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#ff4d94] bg-gradient-to-r from-[#ff2e88]/35 via-[#ff4d94]/25 to-[#ff2e88]/35 px-5 py-4 shadow-[0_14px_40px_-10px_rgba(255,46,136,0.85)]">
          <div className="flex items-center gap-3">
            <span className="flex h-3.5 w-3.5 animate-ping rounded-full bg-white" />
            <div>
              <p className="text-sm font-extrabold text-white">
                📞 {getFlag(incomingFanCallThread.fan.lang)}{" "}
                {incomingFanCallThread.fan.name} กำลังวิดีโอคอลหาดอลลี่!
              </p>
              <p className="text-xs text-[#ffd6e9]">
                กดปุ่มด้านขวาเพื่อเปิดกล้องหน้าเนียน 9:16 และรับสายทันที
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedFanId(incomingFanCallThread.fan.fanId);
              setVideoCallFan(incomingFanCallThread);
            }}
            className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold"
          >
            <Video className="h-4 w-4" />
            <span>รับสายวิดีโอคอลทันที</span>
          </button>
        </div>
      )}

      {/* Admin Top Header & Mode Switcher */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[#ffb6d9]/16 bg-[#130e1a] p-1">
          <button
            id="admin-tab-inbox"
            type="button"
            onClick={() => setAdminTab("inbox")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              adminTab === "inbox"
                ? "bg-[#ff4d94] text-white shadow-[0_6px_18px_-6px_rgba(255,46,136,0.85)]"
                : "text-[#c9b4c0] hover:text-white"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>แชท & คอล ({threads.length})</span>
          </button>
          <button
            id="admin-tab-settings"
            type="button"
            onClick={() => {
              setAdminTab("settings");
              void loadSettings(activePin);
              void refreshThisDevicePushStatus();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              adminTab === "settings"
                ? "bg-[#ff4d94] text-white shadow-[0_6px_18px_-6px_rgba(255,46,136,0.85)]"
                : "text-[#c9b4c0] hover:text-white"
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>ประกาศแจ้งเตือน & ตั้งค่า</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleLockOut}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/20 bg-[#14101b] px-3.5 py-2 text-xs font-medium text-[#d8c3cf] hover:border-[#ff4d94] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>ล็อกหน้าจอ Admin</span>
        </button>
      </div>

      {/* Top Admin Stats Bar */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass-dolly rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-[11px] text-[#ffb6d9]">
            <Download className="h-3.5 w-3.5 text-[#ff4d94]" />
            <span>ยอดโหลดแอป</span>
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            {downloads.toLocaleString()}
          </p>
        </div>

        <div className="glass-dolly rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-[11px] text-[#ffb6d9]">
            <Users className="h-3.5 w-3.5 text-[#ff4d94]" />
            <span>บัญชีที่สมัคร</span>
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            {registeredUsers}
          </p>
        </div>

        <div className="glass-dolly rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-[11px] text-[#ffb6d9]">
            <BellRing className="h-3.5 w-3.5 text-[#ff4d94]" />
            <span>รับแจ้งเตือน (TG+Push)</span>
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            {telegramSubscribers + pushSubscribers}
          </p>
          <p className="text-[10px] text-[#a994a0]">
            ✈️ TG {telegramSubscribers} • 🔔 Push {pushSubscribers}
          </p>
        </div>

        <div className="glass-dolly rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-[11px] text-[#ffb6d9]">
            <PhoneIncoming className="h-3.5 w-3.5 text-[#ff4d94]" />
            <span>สายวิดีโอคอลเข้า</span>
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            {threads.filter((t) => t.callSession?.status === "ringing").length}
          </p>
        </div>
      </div>

      {authError && (
        <div className="mb-4 rounded-2xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 text-xs text-amber-200">
          {authError}
        </div>
      )}

      {adminTab === "settings" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {settingsFeedback && (
            <div
              className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3.5 text-xs font-medium lg:col-span-2 ${
                settingsFeedback.type === "ok"
                  ? "border-emerald-400/40 bg-emerald-500/14 text-emerald-100"
                  : "border-amber-400/40 bg-amber-500/14 text-amber-100"
              }`}
            >
              <CheckCircle2
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  settingsFeedback.type === "ok"
                    ? "text-emerald-300"
                    : "text-amber-300"
                }`}
              />
              <span className="leading-relaxed">{settingsFeedback.text}</span>
            </div>
          )}

          {/* 0. TELEGRAM BOT (@Family_Dolly_bot) LIVE CONTROL CARD */}
          <div className="glass-dolly rounded-[28px] border-[#2AABEE]/40 p-6 lg:col-span-2">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9]">
                    ✈️ Telegram Bot (@Family_Dolly_bot) เชื่อมต่อแล้ว!
                  </h2>
                  <span className="rounded-full bg-[#2AABEE]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#7dd3fc]">
                    ผู้ติดตาม {telegramSubscribers} คน • Admin {telegramAdminBindings} เครื่อง
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#cbb6c2]">
                  ทุกประกาศและแจ้งเตือน LIVE ด้านล่างจะยิงเข้า Telegram แฟนคลับทุกคนอัตโนมัติ (เด้งชัวร์ทั้ง iPhone & Android!) • สำหรับดอลลี่: พิมพ์{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#ffd6e9]">
                    /admin รหัสPIN
                  </code>{" "}
                  ในบอทเพื่อรับแจ้งเตือนทันทีเมื่อแฟนคลับทักแชทหรือโทรวิดีโอคอลเข้ามา
                </p>
              </div>
              <a
                href="https://t.me/Family_Dolly_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#2AABEE] px-5 py-3 text-xs font-extrabold text-white shadow-[0_10px_28px_-8px_rgba(42,171,238,0.85)] transition-transform hover:scale-[1.02]"
              >
                <span>✈️ เปิด @Family_Dolly_bot</span>
              </a>
            </div>
          </div>

          {/* 1. LIVE PUSH SELF-TEST ON THIS DEVICE */}
          <div className="glass-dolly rounded-[28px] border-[#ff4d94]/35 p-6 lg:col-span-2">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#ff4d94]/22 text-[#ff4d94]">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9]">
                      ทดสอบการแจ้งเตือนจริงบนเครื่องนี้ทันที
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        thisDeviceSubscribed
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-200"
                      }`}
                    >
                      {thisDeviceSubscribed
                        ? "เครื่องนี้รับ Push แล้ว ✅"
                        : "ยังไม่ได้ลงทะเบียนเครื่องนี้"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#cbb6c2]">
                    กดปุ่มนี้ครั้งเดียวเพื่อลงทะเบียนเครื่องนี้เข้า Cloud DB แล้วให้เซิร์ฟเวอร์ Vercel ยิงแจ้งเตือนเบื้องหลังจริงเด้งขึ้นมาบนหน้าจอคุณทันที (เพื่อพิสูจน์ว่าแจ้งเตือนเข้าเครื่องจริง 100%)
                  </p>
                  {platform === "ios-safari" && !isStandalone && (
                    <p className="mt-1.5 text-[11px] font-medium text-[#ffb6d9]">
                      💡 สำหรับ iPhone: กดปุ่มแชร์ด้านล่าง Safari → &quot;เพิ่มไปยังหน้าจอโฮม&quot; แล้วเปิดจากไอคอนแอปก่อนกดปุ่มนี้ครับ
                    </p>
                  )}
                </div>
              </div>

              <button
                id="admin-self-test-push-btn"
                type="button"
                disabled={testingPush}
                onClick={() => void handleSelfTestPushOnThisDevice()}
                className="btn-dolly-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-6 py-3.5 text-xs font-extrabold shadow-[0_12px_30px_-8px_rgba(255,46,136,0.85)] disabled:opacity-60"
              >
                {testingPush ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BellRing className="h-4 w-4" />
                )}
                <span>🔔 ทดสอบยิงแจ้งเตือนเข้าเครื่องนี้เลย</span>
              </button>
            </div>
          </div>

          {/* 2. CUSTOM ANNOUNCEMENT PUSH COMPOSER (WRITE ANYTHING -> SEND TO ALL FANS!) */}
          <form
            onSubmit={(e) => void handleCustomAnnouncementBroadcast(e)}
            className="glass-dolly rounded-[28px] p-6 lg:col-span-2"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
                <Megaphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9]">
                  เขียนประกาศแล้วยิงแจ้งเตือนเข้ามือถือแฟนคลับทุกคน
                </h2>
                <p className="text-xs text-[#b6a3ae]">
                  พิมพ์ข้อความประกาศที่อยากบอกแฟนคลับได้เลย ระบบจะยิงแจ้งเตือนเบื้องหลังถึงทุกเครื่อง ({pushSubscribers} เครื่อง) แม้ปิดหน้าเว็บอยู่
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#ffd6e9]">
                  หัวข้อแจ้งเตือน (Title)
                </label>
                <input
                  id="admin-announce-title-input"
                  type="text"
                  maxLength={100}
                  value={announceTitle}
                  onChange={(e) => setAnnounceTitle(e.target.value)}
                  placeholder="เช่น 💕 ประกาศจาก VJ Dolly"
                  className="w-full rounded-2xl border border-[#ffb6d9]/20 bg-[#120f18] px-4 py-2.5 text-sm text-white placeholder-[#7d6975] focus:border-[#ff4d94] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#ffd6e9]">
                  ปลายทางเมื่อแฟนคลับกดแจ้งเตือน
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ANNOUNCEMENT_LINK_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setAnnounceUrl(preset.url)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        announceUrl === preset.url
                          ? "border-[#ff4d94] bg-[#ff4d94]/24 text-white"
                          : "border-[#ffb6d9]/18 bg-[#120f18] text-[#cbb6c2] hover:border-[#ff4d94]/50"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-[#ffd6e9]">
                  ข้อความประกาศ (เขียนอะไรก็ได้ที่จะให้เด้งบนมือถือแฟนคลับ)
                </label>
                <textarea
                  id="admin-announce-body-input"
                  rows={3}
                  maxLength={260}
                  required
                  value={announceBody}
                  onChange={(e) => setAnnounceBody(e.target.value)}
                  placeholder="เช่น คืนนี้ตี 4 เจอกันในไลฟ์น้าา มีโชว์เต้นเพลงใหม่ด้วย 💕 กดเข้าห้องรอเลย!"
                  className="w-full rounded-2xl border border-[#ffb6d9]/20 bg-[#120f18] px-4 py-3 text-sm text-white placeholder-[#7d6975] focus:border-[#ff4d94] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="truncate text-[11px] text-[#a994a0]">
                ลิงก์ปลายทาง: <span className="text-[#ffd6e9]">{announceUrl}</span>
              </p>
              <button
                id="admin-send-custom-broadcast-btn"
                type="submit"
                disabled={broadcasting !== null || !announceBody.trim()}
                className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-extrabold disabled:opacity-50"
              >
                {broadcasting === "custom" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Megaphone className="h-4 w-4" />
                )}
                <span>
                  📢 ยิงแจ้งเตือนประกาศถึงทุกคน ({pushSubscribers} เครื่อง)
                </span>
              </button>
            </div>
          </form>

          {/* 3. Real-Time LIVE Override Control */}
          <div className="glass-dolly rounded-[28px] p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
                <Radio className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9]">
                  ควบคุมป้าย LIVE หน้าเว็บแบบเรียลไทม์
                </h2>
                <p className="text-xs text-[#b6a3ae]">
                  สลับสถานะขึ้นไลฟ์สดให้แถบ LIVE NOW แสดงทันที
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  {
                    id: "auto",
                    label: "อัตโนมัติ (เช็ค TikTok จริง)",
                    desc: "ระบบเช็คห้องไลฟ์ให้อัตโนมัติ",
                  },
                  {
                    id: "live_dolly",
                    label: "🔴 LIVE ช่อง VJ Dolly",
                    desc: "แสดงแถบ LIVE @naomimouymumu",
                  },
                  {
                    id: "live_room",
                    label: "✨ LIVE ห้อง TOP-1919",
                    desc: "แสดงแถบ LIVE @top1919s",
                  },
                  {
                    id: "offline",
                    label: "🌙 โหมดพักผ่อน (Offline)",
                    desc: "แสดงเวลานับถอยหลัง 04:00 น.",
                  },
                ] as const
              ).map((opt) => {
                const active = liveOverride === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={savingSetting}
                    onClick={() => void handleUpdateLiveOverride(opt.id)}
                    className={`rounded-2xl border p-3.5 text-left transition-all ${
                      active
                        ? "border-[#ff4d94] bg-[#ff4d94]/20 text-white"
                        : "border-[#ffb6d9]/16 bg-[#130f1a]/80 text-[#d8c4cf] hover:border-[#ffb6d9]/40"
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.label}</p>
                    <p className="mt-0.5 text-[11px] opacity-80">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Quick 1-Tap LIVE Broadcast Buttons + Change PIN */}
          <div className="space-y-5">
            <div className="glass-dolly rounded-[28px] p-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
                  <BellRing className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[#fff5f9]">
                    ปุ่มลัดยิงแจ้งเตือนขึ้นไลฟ์ (1 แตะ)
                  </h2>
                  <p className="text-xs text-[#b6a3ae]">
                    กดแล้วเด้งเข้าห้องไลฟ์ TikTok ทันทีตามภาษาของแฟนคลับ
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={broadcasting !== null}
                  onClick={() => void handleBroadcastPush("dolly")}
                  className="btn-dolly-primary flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold disabled:opacity-60"
                >
                  {broadcasting === "dolly" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <BellRing className="h-4 w-4" />
                  )}
                  <span>🔴 แจ้งเตือนด่วน: VJ Dolly กำลังไลฟ์สด!</span>
                </button>

                <button
                  type="button"
                  disabled={broadcasting !== null}
                  onClick={() => void handleBroadcastPush("room")}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#ff4d94]/45 bg-[#ff4d94]/14 px-5 py-3 text-xs font-bold text-[#ffd6e9] hover:bg-[#ff4d94] hover:text-white disabled:opacity-60"
                >
                  {broadcasting === "room" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <BellRing className="h-4 w-4" />
                  )}
                  <span>✨ แจ้งเตือนด่วน: ห้อง @TOP-1919 กำลังไลฟ์สด!</span>
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => void handleChangePin(e)}
              className="glass-dolly rounded-[28px] p-6"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-[#fff5f9]">
                    เปลี่ยนรหัส PIN หลังบ้าน
                  </h2>
                  <p className="text-xs text-[#b6a3ae]">
                    บันทึกขึ้น Cloud DB ทันที (4–16 หลัก)
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  id="admin-new-pin-input"
                  type="password"
                  minLength={4}
                  maxLength={16}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="รหัส PIN ใหม่..."
                  className="flex-1 rounded-full border border-[#ffb6d9]/22 bg-[#120f18] px-4 py-2.5 text-sm text-white placeholder-[#85717d] focus:border-[#ff4d94] focus:outline-none"
                />
                <button
                  id="admin-save-pin-btn"
                  type="submit"
                  disabled={savingSetting || newPin.trim().length < 4}
                  className="btn-dolly-primary inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold disabled:opacity-50"
                >
                  {savingSetting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>บันทึก PIN</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* Split Private Inbox (Dolly sees everyone; Fans NEVER see each other) */
        <div className="glass-dolly grid min-h-[65dvh] grid-cols-1 overflow-hidden rounded-[30px] lg:grid-cols-12">
          {/* Left Fan List */}
          <div className="border-b border-[#ffb6d9]/14 bg-[#120e1a]/90 lg:col-span-4 lg:border-r lg:border-b-0">
            <div className="flex items-center justify-between border-b border-[#ffb6d9]/12 px-4 py-3.5">
              <span className="flex items-center gap-2 text-xs font-bold text-[#fff5f9]">
                <MessageSquare className="h-4 w-4 text-[#ff4d94]" />
                <span>กล่องข้อความแฟนคลับ ({threads.length})</span>
              </span>
              <button
                type="button"
                onClick={() => void loadInbox(activePin)}
                className="rounded-full p-1.5 text-[#ffb6d9] hover:bg-[#ff4d94]/16"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </button>
            </div>

            <div className="max-h-[58dvh] divide-y divide-[#ffb6d9]/10 overflow-y-auto">
              {threads.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#9b8693]">
                  ยังไม่มีข้อความจากแฟนคลับ — เมื่อมีแฟนทักเข้ามาในหน้า /chat ข้อความจะขึ้นที่นี่พร้อมแปลเป็นภาษาไทยทันที
                </p>
              ) : (
                threads.map((t) => {
                  const isSelected = selectedThread?.fan.fanId === t.fan.fanId;
                  const isRinging = t.callSession?.status === "ringing";
                  const lastMsg = t.messages[t.messages.length - 1];
                  return (
                    <button
                      key={t.fan.fanId}
                      type="button"
                      onClick={() => setSelectedFanId(t.fan.fanId)}
                      className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                        isSelected ? "bg-[#ff4d94]/18" : "hover:bg-[#ff4d94]/8"
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#ffb6d9]/35 bg-[#1b1526] text-xs font-bold text-[#ffd6e9]">
                        {t.fan.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={t.fan.avatar}
                            alt={t.fan.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          t.fan.name.slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-[#fff5f9]">
                            {getFlag(t.fan.lang)} {t.fan.name}
                          </p>
                          {isRinging ? (
                            <span className="animate-pulse rounded-full bg-[#ff2e88] px-2 py-0.5 text-[10px] font-bold text-white">
                              📞 โทรเข้า!
                            </span>
                          ) : t.unreadForDolly > 0 ? (
                            <span className="rounded-full bg-[#ff4d94] px-2 py-0.5 text-[10px] font-bold text-white">
                              {t.unreadForDolly}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#b6a3ae]">
                          {lastMsg
                            ? lastMsg.sender === "fan"
                              ? lastMsg.translatedText || lastMsg.originalText
                              : `ดอลลี่: ${lastMsg.originalText}`
                            : "เริ่มการสนทนา"}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Active Chat & Dolly Thai Reply Window */}
          <div className="flex flex-col lg:col-span-8">
            {selectedThread ? (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-[#ffb6d9]/14 px-5 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-[#fff5f9]">
                      {getFlag(selectedThread.fan.lang)} {selectedThread.fan.name}
                    </p>
                    <p className="text-[11px] text-[#ffb6d9]">
                      ภาษาของแฟนคลับ: {selectedThread.fan.lang.toUpperCase()} •
                      ดอลลี่พิมพ์ไทยแล้วระบบแปลส่งกลับ + แจ้งเตือนมือถือแฟนอัตโนมัติ
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setVideoCallFan(selectedThread)}
                    className="btn-dolly-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
                  >
                    <Video className="h-4 w-4" />
                    <span>
                      {selectedThread.callSession?.status === "ringing"
                        ? "รับสายวิดีโอคอล (หน้าเนียน)"
                        : "เปิดกล้องคอลหาแฟน"}
                    </span>
                  </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {selectedThread.messages.map((msg) => {
                    const isDolly = msg.sender === "dolly";
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isDolly ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-[20px] px-4 py-3 text-sm ${
                            isDolly
                              ? "bg-gradient-to-br from-[#ff4d94] to-[#e11d74] text-white"
                              : "border border-[#ffb6d9]/18 bg-[#181322] text-[#fff5f9]"
                          }`}
                        >
                          {msg.imageDataUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={msg.imageDataUrl}
                              alt="Fan attachment"
                              className="mb-2 max-h-56 rounded-xl object-cover"
                            />
                          )}
                          {/* Dolly ALWAYS reads Thai first! */}
                          <p className="font-medium">
                            {isDolly ? msg.originalText : msg.translatedText}
                          </p>
                          <p className="mt-1 border-t border-white/15 pt-1 text-[11px] opacity-80">
                            {isDolly
                              ? `ส่งแปล (${msg.targetLang.toUpperCase()}): ${msg.translatedText}`
                              : `ต้นฉบับ (${msg.originalLang.toUpperCase()}): ${msg.originalText}`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => void handleDollyReply(e)}
                  className="flex items-center gap-2 border-t border-[#ffb6d9]/14 bg-[#120e1a]/95 p-4"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`ตอบกลับเป็นภาษาไทย (จะแปลเป็น ${selectedThread.fan.lang.toUpperCase()} อัตโนมัติ)...`}
                    className="flex-1 rounded-full border border-[#ffb6d9]/20 bg-[#181322] px-4 py-2.5 text-sm text-white placeholder-[#8e7a86] focus:border-[#ff4d94] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="btn-dolly-primary flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-[#9b8693]">
                เลือกแฟนคลับจากรายการด้านซ้ายเพื่ออ่านข้อความ (แปลเป็นไทยแล้ว) และตอบกลับได้ทันที
              </div>
            )}
          </div>
        </div>
      )}

      {videoCallFan && (
        <BeautyVideoCallStudio
          open={Boolean(videoCallFan)}
          role="dolly"
          fanId={videoCallFan.fan.fanId}
          fanName={videoCallFan.fan.name}
          fanLang={videoCallFan.fan.lang}
          adminPin={activePin}
          onClose={() => setVideoCallFan(null)}
        />
      )}
    </div>
  );
}
