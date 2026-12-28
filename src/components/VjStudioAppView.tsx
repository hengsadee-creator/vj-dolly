"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  PhoneIncoming,
  Radio,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Video,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import type {
  CallAvailabilityMode,
  PrivateFanThread,
} from "@/lib/chat-store";
import {
  isStandalonePwa,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa";
import {
  BEAUTY_PRESETS,
  loadSavedBeautySettings,
  saveBeautySettings,
  type BeautyFilterSettings,
} from "@/lib/webgl-beauty-camera";
import { BeautyVideoCallStudio } from "./BeautyVideoCallStudio";
import { VjTikTokWeeklyManager } from "./VjTikTokWeeklyManager";

const VJ_PIN_STORAGE = "vj_dolly_admin_pin_session";
const VJ_RINGTONE_STORAGE = "vj_dolly_studio_ringtone_v1";

function playStudioRingtone(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const notes = [880, 1108.73, 1318.51]; // Bright pleasant A5-C#6-E6 triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.35);
    });
  } catch {
    // Ignore autoplay restriction until user taps sound unlock
  }
}

function formatWaitElapsed(startedAt?: string, nowMs = Date.now()): string {
  if (!startedAt) return "00:00";
  const diffSec = Math.max(0, Math.floor((nowMs - Date.parse(startedAt)) / 1000));
  if (!Number.isFinite(diffSec)) return "00:00";
  const m = String(Math.floor(diffSec / 60)).padStart(2, "0");
  const s = String(diffSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export function VjStudioAppView() {
  const [pinInput, setPinInput] = useState("");
  const [activePin, setActivePin] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return window.sessionStorage.getItem(VJ_PIN_STORAGE);
    } catch {
      return null;
    }
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"calls" | "live" | "install">(
    "calls"
  );

  // Incoming Calls & Multi-Caller Queue
  const [threads, setThreads] = useState<PrivateFanThread[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [videoCallFan, setVideoCallFan] = useState<PrivateFanThread | null>(
    null
  );
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [ringtoneEnabled, setRingtoneEnabled] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      const saved = window.localStorage.getItem(VJ_RINGTONE_STORAGE);
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Live Status Switches, Notification Mute & Availability Control
  const [manualDollyLive, setManualDollyLive] = useState(false);
  const [manualRoomLive, setManualRoomLive] = useState(false);
  const [callAvailability, setCallAvailability] =
    useState<CallAvailabilityMode>("online");
  const [muteAdminTelegramAlerts, setMuteAdminTelegramAlerts] = useState(false);
  const [savingSwitch, setSavingSwitch] = useState(false);
  const [broadcasting, setBroadcasting] = useState<"dolly" | "room" | null>(
    null
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // GPU WebGL 17-Tap Beauty Filter Preset & Fine Sliders (synced with BeautyVideoCallStudio!)
  const [beautySettings, setBeautySettings] = useState<BeautyFilterSettings>(
    () => loadSavedBeautySettings("dolly")
  );

  // Dedicated /vj-app PWA Install Prompt
  const [isStandalone, setIsStandalone] = useState(() => isStandalonePwa());
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3500);
  }, []);

  const updateDollyBeauty = (patch: Partial<BeautyFilterSettings>) => {
    setBeautySettings((prev) => {
      const next: BeautyFilterSettings = { ...prev, ...patch };
      saveBeautySettings("dolly", next);
      return next;
    });
  };

  const toggleRingtone = () => {
    const next = !ringtoneEnabled;
    setRingtoneEnabled(next);
    try {
      window.localStorage.setItem(VJ_RINGTONE_STORAGE, String(next));
    } catch {
      // Ignore
    }
    if (next) {
      playStudioRingtone(audioCtxRef);
      showToast("🔊 เปิดเสียงกระดิ่งเรียกเข้าในแอปแล้ว");
    } else {
      showToast("🔕 ปิดเสียงกระดิ่งในแอปแล้ว (สายยังเข้าคิวปกติ)");
    }
  };

  // Capture Android Chrome native PWA install prompt specifically for Dolly VJ Studio
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      showToast("✅ ติดตั้งแอป Dolly VJ Studio ลงหน้าจอมือถือสำเร็จแล้ว!");
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [showToast]);

  const loadSettings = useCallback(
    async (pinToUse: string) => {
      try {
        const res = await fetch(`${apiBase}/api/admin/settings`, {
          headers: { "x-dolly-admin-pin": pinToUse },
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          manualDollyLive?: boolean;
          manualRoomLive?: boolean;
          callAvailability?: CallAvailabilityMode;
          muteAdminTelegramAlerts?: boolean;
        };
        if (typeof data.manualDollyLive === "boolean") {
          setManualDollyLive(data.manualDollyLive);
        }
        if (typeof data.manualRoomLive === "boolean") {
          setManualRoomLive(data.manualRoomLive);
        }
        if (data.callAvailability) {
          setCallAvailability(data.callAvailability);
        }
        if (typeof data.muteAdminTelegramAlerts === "boolean") {
          setMuteAdminTelegramAlerts(data.muteAdminTelegramAlerts);
        }
      } catch {
        // Ignore transient network hiccups
      }
    },
    [apiBase]
  );

  const loadQueue = useCallback(
    async (pinToUse: string) => {
      setLoadingQueue(true);
      try {
        const res = await fetch(`${apiBase}/api/admin/inbox`, {
          headers: { "x-dolly-admin-pin": pinToUse },
          cache: "no-store",
        });
        if (res.status === 401) {
          setAuthError("รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง");
          setActivePin(null);
          try {
            window.sessionStorage.removeItem(VJ_PIN_STORAGE);
          } catch {
            // Ignore
          }
          return false;
        }
        if (!res.ok) return false;
        const data = (await res.json()) as { threads?: PrivateFanThread[] };
        setThreads(data.threads ?? []);
        setAuthError(null);
        return true;
      } catch {
        setAuthError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ต");
        return false;
      } finally {
        setLoadingQueue(false);
      }
    },
    [apiBase]
  );

  // Poll incoming calls every 2 seconds while Studio is open
  useEffect(() => {
    if (!activePin) return;
    const initId = window.setTimeout(() => {
      void loadQueue(activePin);
      void loadSettings(activePin);
    }, 0);
    const id = window.setInterval(() => void loadQueue(activePin), 2000);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [activePin, loadQueue, loadSettings]);

  // All simultaneously ringing callers (FIFO order so Dolly sees everyone waiting & picks who to answer 1-on-1!)
  const incomingFanCalls = threads
    .filter(
      (t) =>
        t.callSession?.status === "ringing" &&
        t.callSession.initiatedBy !== "dolly"
    )
    .sort((a, b) =>
      (a.callSession?.startedAt || a.lastActivityAt).localeCompare(
        b.callSession?.startedAt || b.lastActivityAt
      )
    );

  // Live 1-second wait timer tick when callers are waiting in queue
  useEffect(() => {
    if (!activePin || incomingFanCalls.length === 0) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activePin, incomingFanCalls.length]);

  // Audio ringtone loop whenever one or more fans are ringing & Dolly hasn't muted sound
  useEffect(() => {
    if (
      !activePin ||
      incomingFanCalls.length === 0 ||
      videoCallFan ||
      !ringtoneEnabled
    ) {
      return;
    }
    playStudioRingtone(audioCtxRef);
    const id = window.setInterval(() => {
      playStudioRingtone(audioCtxRef);
    }, 2400);
    return () => window.clearInterval(id);
  }, [activePin, incomingFanCalls.length, ringtoneEnabled, videoCallFan]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) return;

    if (ringtoneEnabled) {
      playStudioRingtone(audioCtxRef);
    }

    const ok = await loadQueue(cleaned);
    if (ok) {
      setActivePin(cleaned);
      setPinInput("");
      try {
        window.sessionStorage.setItem(VJ_PIN_STORAGE, cleaned);
      } catch {
        // Ignore
      }
      void loadSettings(cleaned);
    }
  };

  const handleToggleLiveSwitch = async (
    channel: "dolly" | "room",
    nextVal: boolean
  ) => {
    if (!activePin) return;
    setSavingSwitch(true);
    if (channel === "dolly") setManualDollyLive(nextVal);
    else setManualRoomLive(nextVal);

    try {
      const res = await fetch(`${apiBase}/api/admin/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify(
          channel === "dolly"
            ? { manualDollyLive: nextVal }
            : { manualRoomLive: nextVal }
        ),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          manualDollyLive?: boolean;
          manualRoomLive?: boolean;
        };
        if (typeof data.manualDollyLive === "boolean") {
          setManualDollyLive(data.manualDollyLive);
        }
        if (typeof data.manualRoomLive === "boolean") {
          setManualRoomLive(data.manualRoomLive);
        }
        showToast(
          nextVal
            ? channel === "dolly"
              ? "🔴 เปิดปุ่ม LIVE ช่อง VJ Dolly บนหน้าเว็บเรียบร้อยแล้ว!"
              : "🔴 เปิดปุ่ม LIVE ห้อง @TOP-1919 บนหน้าเว็บเรียบร้อยแล้ว!"
            : "✅ ปิดสถานะ LIVE แล้ว (หน้าเว็บซ่อนปุ่มเข้าห้องไลฟ์ทันที)"
        );
      }
    } finally {
      setSavingSwitch(false);
    }
  };

  const handleToggleTelegramMute = async (nextMuted: boolean) => {
    if (!activePin) return;
    setMuteAdminTelegramAlerts(nextMuted);
    setSavingSwitch(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify({ muteAdminTelegramAlerts: nextMuted }),
      });
      if (res.ok) {
        showToast(
          nextMuted
            ? "🔕 ปิดแจ้งเตือนสายเข้าผ่าน Telegram แล้ว (ยังเห็นคิวในแอปปกติ)"
            : "🔔 เปิดแจ้งเตือนสายเข้าผ่าน Telegram เรียบร้อยแล้ว!"
        );
      }
    } finally {
      setSavingSwitch(false);
    }
  };

  const handleUpdateAvailability = async (mode: CallAvailabilityMode) => {
    if (!activePin) return;
    setCallAvailability(mode);
    setSavingSwitch(true);
    try {
      const res = await fetch(`${apiBase}/api/admin/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify({ callAvailability: mode }),
      });
      if (res.ok) {
        showToast(
          mode === "online"
            ? "🟢 เปลี่ยนสถานะเป็น: พร้อมรับสายวิดีโอคอลแล้ว"
            : mode === "busy"
              ? "🟡 เปลี่ยนสถานะเป็น: สายไม่ว่าง (แฟนคลับจะต่อคิวรอสายได้ยาวๆ)"
              : "🔕 เปลี่ยนสถานะเป็น: พักผ่อน (ปิดแจ้งเตือนชั่วคราว)"
        );
      }
    } finally {
      setSavingSwitch(false);
    }
  };

  const handleBroadcastLiveAlert = async (channel: "dolly" | "room") => {
    if (!activePin) return;
    setBroadcasting(channel);
    try {
      const res = await fetch(`${apiBase}/api/admin/settings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dolly-admin-pin": activePin,
        },
        body: JSON.stringify({
          broadcastChannel: channel,
          ...(channel === "dolly"
            ? { manualDollyLive: true }
            : { manualRoomLive: true }),
        }),
      });
      if (res.ok) {
        if (channel === "dolly") setManualDollyLive(true);
        else setManualRoomLive(true);
        showToast("📣 ยิงแจ้งเตือนขึ้นไลฟ์เข้ามือถือแฟนคลับ + Telegram เรียบร้อยแล้ว!");
      }
    } finally {
      setBroadcasting(null);
    }
  };

  const handleDeclineCaller = async (fanId: string, fanName: string) => {
    if (!activePin) return;
    await fetch(`${apiBase}/api/call`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-dolly-admin-pin": activePin,
      },
      body: JSON.stringify({ action: "decline", fanId, speaker: "dolly" }),
    }).catch(() => {});
    showToast(`✖ ข้ามสายของ ${fanName} เรียบร้อยแล้ว`);
    void loadQueue(activePin);
  };

  const handleClearQueue = async (fanId: string) => {
    if (!activePin) return;
    await fetch(`${apiBase}/api/call`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-dolly-admin-pin": activePin,
      },
      body: JSON.stringify({ action: "clear", fanId, speaker: "dolly" }),
    }).catch(() => {});
    void loadQueue(activePin);
  };

  const handleTriggerPwaInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } catch {
      // Fallback to manual instructions below
    }
  };

  const handleLogout = () => {
    setActivePin(null);
    try {
      window.sessionStorage.removeItem(VJ_PIN_STORAGE);
    } catch {
      // Ignore
    }
  };

  const getFlag = (code: string) =>
    LANGUAGE_OPTIONS.find((l) => l.code === code)?.flag ?? "🌐";
  const getLangName = (code: string) =>
    LANGUAGE_OPTIONS.find((l) => l.code === code)?.nativeName ??
    code.toUpperCase();

  const sortedQueue = [...threads].sort((a, b) => {
    const score = (t: PrivateFanThread) =>
      t.callSession?.status === "ringing"
        ? 3
        : t.callSession?.status === "active"
          ? 2
          : t.callSession
            ? 1
            : 0;
    const diff = score(b) - score(a);
    if (diff !== 0) return diff;
    return b.lastActivityAt.localeCompare(a.lastActivityAt);
  });

  // 1. Dedicated PIN Lock Screen for Dolly VJ Studio
  if (!activePin) {
    return (
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-center px-5 py-8">
        <form
          onSubmit={(e) => void handleUnlock(e)}
          className="glass-dolly w-full rounded-[34px] border border-[#ff4d94]/35 p-7 text-center shadow-[0_24px_70px_-18px_rgba(255,46,136,0.45)]"
        >
          <div className="relative mx-auto h-20 w-20 overflow-hidden rounded-[24px] border-2 border-[#ff4d94] shadow-[0_0_30px_rgba(255,46,136,0.6)]">
            <Image
              src={withBasePath("/icons/vj-studio-192.png")}
              alt="Dolly VJ Studio"
              fill
              sizes="80px"
              className="object-cover"
              priority
            />
          </div>

          <p className="mt-4 text-[11px] font-bold tracking-[0.26em] text-[#ff4d94] uppercase">
            DEDICATED VJ APP
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            Dolly VJ Studio
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[#cbb6c2]">
            แอปส่วนตัวของดอลลี่ — เลือกรับสายวิดีโอคอล 1 ต่อ 1 พร้อมกล้องฟิลเตอร์หน้าเนียนกริบ 9:16 และคุมปุ่ม LIVE
          </p>

          <input
            id="vj-studio-pin-input"
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="กรอกรหัส PIN ของดอลลี่"
            className="mt-5 w-full rounded-2xl border border-[#ffb6d9]/25 bg-[#120e19] px-4 py-3.5 text-center font-mono text-lg tracking-[0.22em] text-white placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder-[#7f6a77] focus:border-[#ff4d94] focus:outline-none"
          />

          {authError && (
            <p className="mt-2.5 text-xs font-medium text-amber-300">
              {authError}
            </p>
          )}

          <button
            id="vj-studio-unlock-btn"
            type="submit"
            disabled={loadingQueue}
            className="btn-dolly-primary mt-4 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-extrabold shadow-[0_14px_34px_-8px_rgba(255,46,136,0.85)]"
          >
            {loadingQueue ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : (
              <Lock className="h-4.5 w-4.5" />
            )}
            <span>เข้าสู่ Dolly VJ Studio</span>
          </button>

          {!isStandalone && (
            <p className="mt-4 text-[11px] text-[#a58f9c]">
              💡 เคล็ดลับ: ติดตั้งหน้านี้ลงหน้าจอโฮมมือถือเพื่อเปิดใช้งานเหมือนแอปแยกส่วนตัว!
            </p>
          )}
        </form>
      </div>
    );
  }

  // 2. Main Standalone Mobile-First VJ Studio Workspace
  return (
    <div
      className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col px-4"
      style={{
        paddingTop: "max(0.9rem, env(safe-area-inset-top, 0px))",
        paddingBottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))",
      }}
    >
      {/* Top Studio Header */}
      <header className="flex items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl border border-[#ff4d94]/70">
            <Image
              src={withBasePath("/icons/vj-studio-192.png")}
              alt="Dolly VJ Studio"
              fill
              sizes="44px"
              className="object-cover"
            />
          </div>
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#fff5f9]">
              Dolly VJ Studio
            </h1>
            <p className="text-[11px] text-[#ffb6d9]">
              {manualDollyLive || manualRoomLive
                ? "🔴 ปุ่ม LIVE เปิดแสดงอยู่บนเว็บ"
                : muteAdminTelegramAlerts
                  ? "🔕 โหมดเงียบ (ปิดแจ้งเตือน Telegram)"
                  : "🌙 เว็บอยู่ในโหมดพักผ่อน (ซ่อนปุ่ม LIVE)"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            id="vj-header-ringtone-btn"
            type="button"
            onClick={toggleRingtone}
            title={ringtoneEnabled ? "เสียงเรียกเข้าเปิดอยู่" : "เสียงเรียกเข้าปิดอยู่"}
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
              ringtoneEnabled
                ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-300"
                : "border-white/15 bg-[#15111e] text-[#9b8693]"
            }`}
          >
            {ringtoneEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title="ล็อกแอป"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffb6d9]/18 bg-[#15111e] text-[#cbb6c2] hover:border-[#ff4d94] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Instant Feedback Toast */}
      {toastMsg && (
        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-emerald-400/45 bg-emerald-500/18 px-4 py-3 text-xs font-bold text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* MULTI-CALLER LIVE RINGING QUEUE BANNER (Shows ALL simultaneous callers so Dolly chooses who to accept 1-on-1!) */}
      {incomingFanCalls.length > 0 && !videoCallFan && (
        <div
          id="vj-incoming-call-banner"
          className="mb-4 rounded-[28px] border-2 border-[#ff4d94] bg-gradient-to-br from-[#ff2e88]/35 via-[#ff4d94]/22 to-[#170f20] p-4 shadow-[0_18px_50px_-10px_rgba(255,46,136,0.85)]"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 animate-bounce items-center justify-center rounded-full bg-[#ff2e88] text-white shadow-lg">
                <PhoneIncoming className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-extrabold tracking-wide text-[#ffd6e9]">
                  สายรอรับตอนนี้ ({incomingFanCalls.length} คน)
                </p>
                <p className="text-[11px] text-white/80">
                  เลือกกดรับทีละคน (1 ต่อ 1) คนอื่นจะรอคิวต่อโดยไม่เห็นกัน
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {incomingFanCalls.map((caller, index) => (
              <div
                key={caller.fan.fanId}
                className="rounded-2xl border border-white/15 bg-black/45 p-3.5 backdrop-blur-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-white">
                      <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#ff4d94] text-[10px] font-black text-white">
                        {index + 1}
                      </span>
                      {getFlag(caller.fan.lang)} {caller.fan.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#ffd6e9]">
                      <span>{getLangName(caller.fan.lang)} → แปลไทยสด</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-amber-200">
                        <Clock className="h-3 w-3" />
                        รอสาย {formatWaitElapsed(caller.callSession?.startedAt, nowTick)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    id={index === 0 ? "vj-accept-call-btn" : undefined}
                    type="button"
                    onClick={() => setVideoCallFan(caller)}
                    className="btn-dolly-primary flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-3 text-xs font-extrabold shadow-[0_10px_28px_-6px_rgba(255,46,136,0.9)]"
                  >
                    <Video className="h-4 w-4" />
                    <span>รับสายคนนี้ (กล้องเนียน 9:16)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleDeclineCaller(caller.fan.fanId, caller.fan.name)
                    }
                    className="flex h-10 shrink-0 items-center justify-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 text-[11px] font-bold text-white/85 hover:bg-rose-500/30 hover:text-white"
                    title="ข้ามสายนี้"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>ข้าม</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: INCOMING CALL HUB & AVAILABILITY SWITCH */}
      {activeTab === "calls" && (
        <div className="space-y-4">
          {/* Quick 1-on-1 Call Availability & DND Selector */}
          <div className="glass-dolly rounded-[26px] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#ffd6e9]">
                สถานะรับสายของดอลลี่ (แสดงบนเว็บแฟนคลับ)
              </p>
              <button
                type="button"
                onClick={() =>
                  void handleToggleTelegramMute(!muteAdminTelegramAlerts)
                }
                disabled={savingSwitch}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition-colors ${
                  muteAdminTelegramAlerts
                    ? "border-amber-400/45 bg-amber-500/20 text-amber-200"
                    : "border-white/15 bg-[#120e19] text-[#cbb6c2]"
                }`}
              >
                {muteAdminTelegramAlerts ? (
                  <>
                    <BellOff className="h-3 w-3" />
                    <span>ปิดเตือน TG</span>
                  </>
                ) : (
                  <>
                    <Bell className="h-3 w-3 text-emerald-300" />
                    <span>เตือน TG เปิด</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: "online" as const,
                    label: "🟢 พร้อมรับสาย",
                    activeClass:
                      "border-emerald-400 bg-emerald-500/25 text-emerald-100",
                  },
                  {
                    id: "busy" as const,
                    label: "🟡 ไม่ว่าง/รอคิว",
                    activeClass:
                      "border-amber-400 bg-amber-500/25 text-amber-100",
                  },
                  {
                    id: "offline" as const,
                    label: "🔕 พักผ่อน",
                    activeClass:
                      "border-zinc-400 bg-zinc-500/25 text-white",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={savingSwitch}
                  onClick={() => void handleUpdateAvailability(opt.id)}
                  className={`rounded-2xl border px-2 py-2.5 text-center text-xs font-bold transition-all ${
                    callAvailability === opt.id
                      ? opt.activeClass
                      : "border-[#ffb6d9]/14 bg-[#120e19] text-[#a994a0] hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[#a58f9c]">
              {callAvailability === "busy"
                ? "🟡 แฟนคลับที่โทรเข้ามาจะขึ้นหน้า \"กำลังรอสาย (คิว #N)\" รอต่อยาวๆ จนกว่าดอลลี่จะกดเลือก"
                : callAvailability === "offline"
                  ? "🔕 ปิดแจ้งเตือน Telegram อัตโนมัติระหว่างพักผ่อน"
                  : "🟢 แฟนคลับโทรเข้าได้ทันที และดอลลี่เลือกกดรับทีละคนได้เสมอ"}
            </p>
          </div>

          {/* Incoming Call Queue Card */}
          <div className="glass-dolly rounded-[28px] p-5">
            <div className="flex items-center justify-between gap-2 pb-3.5">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[#fff5f9]">
                  คิววิดีโอคอลทั้งหมด ({sortedQueue.length})
                </h2>
                <p className="text-[11px] text-[#b6a3ae]">
                  คุยแบบ 1 ต่อ 1 แยกห้องส่วนตัว • วางสายแล้วล้างซับแปลอัตโนมัติ 100%
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadQueue(activePin)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffb6d9]/20 bg-[#14101c] text-[#ffd6e9]"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingQueue ? "animate-spin" : ""}`}
                />
              </button>
            </div>

            {sortedQueue.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ff4d94]/14 text-[#ff4d94]">
                  <PhoneIncoming className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-bold text-[#fff5f9]">
                  ยังไม่มีสายเข้าในตอนนี้ค่ะ
                </p>
                <p className="mt-1 text-xs text-[#9b8693]">
                  เปิดหน้านี้ค้างไว้ เมื่อมีแฟนคลับหลายคนกดโทรเข้ามา รายชื่อจะขึ้นเรียงให้ดอลลี่เลือกรับสายได้ทันที
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {sortedQueue.map((t) => {
                  const st = t.callSession?.status;
                  const isRinging = st === "ringing";
                  const isActive = st === "active";

                  return (
                    <div
                      key={t.fan.fanId}
                      className={`rounded-[22px] border p-4 ${
                        isRinging
                          ? "border-[#ff4d94] bg-[#ff2e88]/18"
                          : isActive
                            ? "border-emerald-400/50 bg-emerald-500/12"
                            : "border-[#ffb6d9]/14 bg-[#14101c]/90"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-white">
                            {getFlag(t.fan.lang)} {t.fan.name}
                          </p>
                          <p className="mt-0.5 text-xs text-[#ffb6d9]">
                            {getLangName(t.fan.lang)} •{" "}
                            {t.fan.lang === "th"
                              ? "คุยภาษาไทยตรงกัน"
                              : `แปลอัตโนมัติ ${t.fan.lang.toUpperCase()} ↔ ไทย`}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                            isRinging
                              ? "animate-pulse bg-[#ff2e88] text-white"
                              : isActive
                                ? "bg-emerald-500/25 text-emerald-300"
                                : "border border-white/15 text-[#9b8693]"
                          }`}
                        >
                          {isRinging
                            ? `📞 รอสาย ${formatWaitElapsed(t.callSession?.startedAt, nowTick)}`
                            : isActive
                              ? "🟢 กำลังคุย"
                              : "จบสายแล้ว"}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setVideoCallFan(t)}
                          className="btn-dolly-primary flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-xs font-extrabold"
                        >
                          <Video className="h-4 w-4" />
                          <span>
                            {isRinging ? "รับสายคนนี้เลย" : "โทรกลับหาคนนี้"}
                          </span>
                        </button>
                        {isRinging ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleDeclineCaller(t.fan.fanId, t.fan.name)
                            }
                            className="flex h-10 items-center justify-center gap-1 rounded-full border border-white/15 bg-[#100c16] px-3 text-[11px] font-bold text-[#cbb6c2] hover:text-rose-300"
                            title="ข้ามสายนี้"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>ข้าม</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleClearQueue(t.fan.fanId)}
                            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#ffb6d9]/18 bg-[#100c16] text-[#a58e9b] hover:text-rose-300"
                            title="ลบออกจากคิว"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: STUDIO CONTROLS (NOTIFICATIONS + BEAUTY CAMERA + LIVE OVERRIDE) */}
      {activeTab === "live" && (
        <div className="space-y-4">
          {/* Card A: Notification & DND Controls */}
          <div className="glass-dolly rounded-[28px] p-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#fff5f9]">
                  ตั้งค่าการแจ้งเตือนของดอลลี่
                </h2>
                <p className="text-xs text-[#b6a3ae]">
                  เปิด-ปิดเสียงเรียกเข้าและการแจ้งเตือน Telegram ได้อิสระทุกเวลา
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {/* Toggle 1: In-App Ringtone */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#ffb6d9]/16 bg-[#130f1b] p-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white">
                    🔊 เสียงกระดิ่งสายเข้าในแอป
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#b6a3ae]">
                    {ringtoneEnabled
                      ? "เปิดอยู่ — มีเสียงแจ้งเตือนเมื่อแฟนคลับกดโทร"
                      : "ปิดเสียงแล้ว — แสดงเฉพาะแถบคิวบนหน้าจอ"}
                  </p>
                </div>
                <button
                  id="vj-toggle-ringtone"
                  type="button"
                  role="switch"
                  aria-checked={ringtoneEnabled}
                  onClick={toggleRingtone}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
                    ringtoneEnabled ? "bg-emerald-500" : "bg-white/15"
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      ringtoneEnabled ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Toggle 2: Telegram Incoming Call Alerts */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#ffb6d9]/16 bg-[#130f1b] p-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white">
                    ✈️ แจ้งเตือนสายเข้าผ่าน Telegram
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#b6a3ae]">
                    {muteAdminTelegramAlerts
                      ? "ปิดอยู่ — ไม่เด้งข้อความเข้า Telegram ของดอลลี่"
                      : "เปิดอยู่ — เด้งแจ้งเตือนเข้า Telegram ทันทีที่มีคนโทร"}
                  </p>
                </div>
                <button
                  id="vj-toggle-telegram-alerts"
                  type="button"
                  role="switch"
                  aria-checked={!muteAdminTelegramAlerts}
                  disabled={savingSwitch}
                  onClick={() =>
                    void handleToggleTelegramMute(!muteAdminTelegramAlerts)
                  }
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
                    !muteAdminTelegramAlerts ? "bg-emerald-500" : "bg-white/15"
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      !muteAdminTelegramAlerts ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Card B: GPU WebGL 17-Tap Beauty Filter Setup (หน้าใส เนียนกริบ ลดสิว) */}
          <div className="glass-dolly rounded-[28px] p-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#fff5f9]">
                  กล้องแนวตั้ง 9:16 + ฟิลเตอร์หน้าเนียนกริบ
                </h2>
                <p className="text-xs text-[#b6a3ae]">
                  เนียนเฉพาะผิว/ลดสิวด้วย WebGL 17-Tap (ตา-คิ้ว-ปากยังคมชัด ฝั่งแฟนคลับเห็นเนียนเหมือนกัน!)
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: "off", label: "ปิด" },
                  { id: "natural", label: "ธรรมชาติ" },
                  { id: "smooth", label: "เนียนกริบ" },
                  { id: "angel", label: "ออร่า ✨" },
                ] as const
              ).map((preset) => {
                const target = BEAUTY_PRESETS[preset.id].settings;
                const isSelected =
                  beautySettings.enabled === target.enabled &&
                  Math.abs(beautySettings.smooth - target.smooth) <= 5 &&
                  Math.abs(beautySettings.brighten - target.brighten) <= 5;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      updateDollyBeauty({ ...target, compareRaw: false });
                      showToast(`✨ เลือกฟิลเตอร์ "${preset.label}" แล้ว`);
                    }}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold transition-colors ${
                      isSelected
                        ? "border-[#ff4d94] bg-[#ff2e88]/30 text-white"
                        : "border-[#ffb6d9]/14 bg-[#130f1b] text-[#b6a3ae] hover:text-white"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#ffd6e9]">
              <label className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold">✨ หน้าเนียน/ลดสิว</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={beautySettings.smooth}
                  onChange={(e) =>
                    updateDollyBeauty({
                      enabled: true,
                      smooth: Number(e.target.value),
                    })
                  }
                  className="h-1.5 flex-1 accent-[#ff4d94]"
                />
                <span className="w-8 text-right font-mono text-white">
                  {beautySettings.smooth}
                </span>
              </label>

              <label className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold">💡 ผิวขาวใส</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={beautySettings.brighten}
                  onChange={(e) =>
                    updateDollyBeauty({
                      enabled: true,
                      brighten: Number(e.target.value),
                    })
                  }
                  className="h-1.5 flex-1 accent-[#ff4d94]"
                />
                <span className="w-8 text-right font-mono text-white">
                  {beautySettings.brighten}
                </span>
              </label>

              <label className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold">🌸 แก้มใสอมชมพู</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={beautySettings.rosy}
                  onChange={(e) =>
                    updateDollyBeauty({
                      enabled: true,
                      rosy: Number(e.target.value),
                    })
                  }
                  className="h-1.5 flex-1 accent-[#ff4d94]"
                />
                <span className="w-8 text-right font-mono text-white">
                  {beautySettings.rosy}
                </span>
              </label>
            </div>
          </div>

          {/* Card C: One-Tap LIVE Status Override Switches */}
          <div className="glass-dolly rounded-[28px] p-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#ff4d94]/20 text-[#ff4d94]">
                <Radio className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#fff5f9]">
                  สวิตช์เปิด-ปิดปุ่ม LIVE บนหน้าเว็บ
                </h2>
                <p className="text-xs text-[#b6a3ae]">
                  เมื่อปิดอยู่ หน้าเว็บจะซ่อนปุ่มเข้าห้องไลฟ์ทั้งหมด (โชว์เฉพาะโปรไฟล์ TikTok)
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {/* Switch 1: Dolly Personal Channel (@naomimouymumu) */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#ffb6d9]/18 bg-[#130f1b] p-4">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white">
                    🔴 ช่อง VJ Dolly (@{PROFILE_CONFIG.tiktokUsername})
                  </p>
                  <p className="mt-0.5 text-xs text-[#b6a3ae]">
                    {manualDollyLive
                      ? "กำลังแสดงปุ่ม 🔴 LIVE NOW บนเว็บแฟนคลับ"
                      : "ปิดอยู่ — หน้าเว็บซ่อนปุ่มเข้าห้องไลฟ์"}
                  </p>
                </div>

                <button
                  id="vj-toggle-dolly-live"
                  type="button"
                  role="switch"
                  aria-checked={manualDollyLive}
                  disabled={savingSwitch}
                  onClick={() =>
                    void handleToggleLiveSwitch("dolly", !manualDollyLive)
                  }
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
                    manualDollyLive ? "bg-[#ff2e88]" : "bg-white/15"
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      manualDollyLive ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Switch 2: Room TOP-1919 (@top1919s) */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#ffb6d9]/18 bg-[#130f1b] p-4">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white">
                    ✨ ห้อง TOP-1919 (@{PROFILE_CONFIG.agencyTiktokUsername})
                  </p>
                  <p className="mt-0.5 text-xs text-[#b6a3ae]">
                    {manualRoomLive
                      ? "กำลังแสดงปุ่ม 🔴 LIVE NOW ห้อง TOP-1919"
                      : "ปิดอยู่ — หน้าเว็บซ่อนปุ่มเข้าห้องไลฟ์"}
                  </p>
                </div>

                <button
                  id="vj-toggle-room-live"
                  type="button"
                  role="switch"
                  aria-checked={manualRoomLive}
                  disabled={savingSwitch}
                  onClick={() =>
                    void handleToggleLiveSwitch("room", !manualRoomLive)
                  }
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${
                    manualRoomLive ? "bg-[#ff2e88]" : "bg-white/15"
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                      manualRoomLive ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Card D: 1-Tap LIVE Broadcast Notification to Fans & Telegram */}
          <div className="glass-dolly rounded-[28px] p-5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#fff5f9]">
              <BellRing className="h-4 w-4 text-[#ff4d94]" />
              <span>ยิงแจ้งเตือนขึ้นไลฟ์เข้ามือถือแฟนคลับ + Telegram</span>
            </h3>
            <p className="mt-1 text-xs text-[#b6a3ae]">
              กดปุ่มเดียวเปิดสถานะ LIVE บนเว็บ พร้อมส่งแจ้งเตือนเข้าเครื่องแฟนคลับทันที
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                disabled={broadcasting !== null}
                onClick={() => void handleBroadcastLiveAlert("dolly")}
                className="btn-dolly-primary flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-xs font-extrabold disabled:opacity-60"
              >
                {broadcasting === "dolly" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                <span>🔴 แจ้งเตือนด่วน: ช่อง VJ Dolly ขึ้นไลฟ์แล้ว!</span>
              </button>

              <button
                type="button"
                disabled={broadcasting !== null}
                onClick={() => void handleBroadcastLiveAlert("room")}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#ff4d94]/50 bg-[#ff4d94]/15 px-5 py-3.5 text-xs font-extrabold text-[#ffd6e9] hover:bg-[#ff4d94] hover:text-white disabled:opacity-60"
              >
                {broadcasting === "room" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>✨ แจ้งเตือนด่วน: ห้อง @TOP-1919 ขึ้นไลฟ์แล้ว!</span>
              </button>
            </div>
          </div>

          <VjTikTokWeeklyManager
            adminPin={activePin}
            apiBase={apiBase}
            onToast={showToast}
          />
        </div>
      )}

      {/* TAB 3: DEDICATED PWA INSTALL GUIDE FOR DOLLY */}
      {activeTab === "install" && (
        <div className="space-y-4">
          <div className="glass-dolly rounded-[28px] p-5">
            <div className="flex items-center gap-3.5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-[#ff4d94]">
                <Image
                  src={withBasePath("/icons/vj-studio-192.png")}
                  alt="Dolly VJ Studio Icon"
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[#fff5f9]">
                  ติดตั้งแอป Dolly VJ Studio
                </h2>
                <p className="text-xs text-[#b6a3ae]">
                  แยกไอคอนออกมาต่างหากจากเว็บแฟนคลับ เปิดเต็มจอไม่มีแถบเบราว์เซอร์
                </p>
              </div>
            </div>

            {isStandalone ? (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-400/45 bg-emerald-500/18 px-4 py-3 text-xs font-bold text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  เย้! ตอนนี้ดอลลี่กำลังเปิดใช้งานผ่านแอป Dolly VJ Studio บนหน้าจอมือถืออยู่แล้วค่ะ
                </span>
              </div>
            ) : (
              <>
                {deferredPrompt && (
                  <button
                    type="button"
                    onClick={() => void handleTriggerPwaInstall()}
                    className="btn-dolly-primary mt-4 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-extrabold"
                  >
                    <Download className="h-4.5 w-4.5" />
                    <span>ติดตั้ง Dolly VJ Studio ลงเครื่องเลย</span>
                  </button>
                )}

                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-[#ffb6d9]/16 bg-[#130f1a] p-4">
                    <p className="text-xs font-extrabold text-[#ffb6d9]">
                      🍎 สำหรับ iPhone (เปิดผ่าน Safari เท่านั้น)
                    </p>
                    <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#e9d8e2]">
                      <li>1. เปิดหน้า <b>vj-dolly.vercel.app/vj-app</b> ด้วยแอป Safari</li>
                      <li>2. แตะปุ่ม <b>แชร์ (ไอคอนสี่เหลี่ยมมีลูกศรชี้ขึ้น ↑)</b> ด้านล่างจอ</li>
                      <li>3. เลื่อนลงมาแตะ <b>&ldquo;เพิ่มไปยังหน้าจอโฮม&rdquo; (Add to Home Screen)</b> แล้วกด <b>เพิ่ม</b></li>
                    </ol>
                  </div>

                  <div className="rounded-2xl border border-[#ffb6d9]/16 bg-[#130f1a] p-4">
                    <p className="text-xs font-extrabold text-[#ffb6d9]">
                      🤖 สำหรับ Android (เปิดผ่าน Google Chrome)
                    </p>
                    <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#e9d8e2]">
                      <li>1. เปิดหน้า <b>vj-dolly.vercel.app/vj-app</b> ด้วย Google Chrome</li>
                      <li>2. แตะจุด 3 จุด <b>(⋮)</b> ที่มุมขวาบน</li>
                      <li>3. แตะ <b>&ldquo;ติดตั้งแอป&rdquo; (Install App)</b> หรือ <b>&ldquo;เพิ่มลงหน้าจอหลัก&rdquo;</b></li>
                    </ol>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Quick Links to Advanced Settings & Public Preview */}
          <div className="glass-dolly flex flex-col gap-2.5 rounded-[26px] p-4">
            <Link
              href="/admin"
              className="flex items-center justify-between rounded-2xl border border-[#ffb6d9]/16 bg-[#130f1a] px-4 py-3 text-xs font-bold text-[#ffd6e9] hover:border-[#ff4d94]"
            >
              <span>⚙️ ตั้งค่าขั้นสูง (เปลี่ยนรหัส PIN / ประกาศกำหนดเอง)</span>
              <ExternalLink className="h-4 w-4 text-[#ff4d94]" />
            </Link>
            <Link
              href="/"
              className="flex items-center justify-between rounded-2xl border border-[#ffb6d9]/16 bg-[#130f1a] px-4 py-3 text-xs font-bold text-[#ffd6e9] hover:border-[#ff4d94]"
            >
              <span>🌐 ดูหน้าเว็บแฟนคลับ (vj-dolly.vercel.app)</span>
              <ExternalLink className="h-4 w-4 text-[#ff4d94]" />
            </Link>
          </div>
        </div>
      )}

      {/* Dedicated Mobile Bottom Tab Bar for Dolly VJ Studio */}
      <nav
        aria-label="Dolly VJ Studio navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#ffb6d9]/18 bg-[#0e0b14]/95 px-4 pt-2 backdrop-blur-2xl"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto grid max-w-xl grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("calls")}
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-bold transition-colors ${
              activeTab === "calls"
                ? "bg-[#ff4d94]/22 text-[#fff5f9]"
                : "text-[#9f8a96]"
            }`}
          >
            <div className="relative">
              <Video
                className={`h-5 w-5 ${
                  activeTab === "calls" ? "text-[#ff4d94]" : ""
                }`}
              />
              {incomingFanCalls.length > 0 && (
                <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff2e88] px-1 text-[9px] font-black text-white">
                  {incomingFanCalls.length}
                </span>
              )}
            </div>
            <span>รับสายคอล</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("live")}
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-bold transition-colors ${
              activeTab === "live"
                ? "bg-[#ff4d94]/22 text-[#fff5f9]"
                : "text-[#9f8a96]"
            }`}
          >
            <div className="relative">
              <SlidersHorizontal
                className={`h-5 w-5 ${
                  activeTab === "live" ? "text-[#ff4d94]" : ""
                }`}
              />
              {(manualDollyLive || manualRoomLive) && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-rose-500" />
              )}
            </div>
            <span>ตั้งค่า & ไลฟ์</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("install")}
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-bold transition-colors ${
              activeTab === "install"
                ? "bg-[#ff4d94]/22 text-[#fff5f9]"
                : "text-[#9f8a96]"
            }`}
          >
            <Smartphone
              className={`h-5 w-5 ${
                activeTab === "install" ? "text-[#ff4d94]" : ""
              }`}
            />
            <span>ติดตั้งแอป</span>
          </button>
        </div>
      </nav>

      {/* Auto-Starting Portrait 9:16 Video Call Screen with WebGL Beauty Shader, Huge Thai Subtitles & Auto-Wipe */}
      {videoCallFan && (
        <BeautyVideoCallStudio
          open={Boolean(videoCallFan)}
          role="dolly"
          fanId={videoCallFan.fan.fanId}
          fanName={videoCallFan.fan.name}
          fanLang={videoCallFan.fan.lang}
          adminPin={activePin}
          autoConnect
          onClose={() => {
            setVideoCallFan(null);
            if (activePin) void loadQueue(activePin);
          }}
        />
      )}
    </div>
  );
}
