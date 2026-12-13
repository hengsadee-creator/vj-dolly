"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Download,
  Lock,
  MessageSquare,
  PhoneIncoming,
  RefreshCw,
  Send,
  Shield,
  Users,
  Video,
} from "lucide-react";
import { LANGUAGE_OPTIONS } from "@/i18n/dictionaries";
import type { PrivateFanThread } from "@/lib/chat-store";
import { BeautyVideoCallStudio } from "./BeautyVideoCallStudio";

const ADMIN_PIN_STORAGE = "vj_dolly_admin_pin_session";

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

  const [threads, setThreads] = useState<PrivateFanThread[]>([]);
  const [downloads, setDownloads] = useState<number>(1248);
  const [selectedFanId, setSelectedFanId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [videoCallFan, setVideoCallFan] = useState<PrivateFanThread | null>(
    null
  );

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
  const hasBackend = !isStaticExport || Boolean(apiBase);

  const loadInbox = useCallback(
    async (pinToUse: string) => {
      if (!hasBackend) {
        setAuthError(
          "โหมด Admin Inbox แบบเรียลไทม์ต้องใช้งานบน Vercel / Server (ตอนนี้แสดงตัวอย่าง UI บน Static Host)"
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
    const initId = window.setTimeout(() => void loadInbox(activePin), 0);
    if (!hasBackend) return () => window.clearTimeout(initId);
    const id = window.setInterval(() => void loadInbox(activePin), 3500);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [activePin, hasBackend, loadInbox]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) return;
    if (!hasBackend && cleaned === "1919") {
      setActivePin(cleaned);
      window.sessionStorage.setItem(ADMIN_PIN_STORAGE, cleaned);
      return;
    }
    const ok = await loadInbox(cleaned);
    if (ok) {
      setActivePin(cleaned);
      try {
        window.sessionStorage.setItem(ADMIN_PIN_STORAGE, cleaned);
      } catch {
        // Ignore
      }
    }
  };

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
            พื้นที่สำหรับดอลลี่เท่านั้น — ตอบแชทแฟนคลับทุกภาษาเป็นภาษาไทย & รับสาย Video Call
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
            className="btn-dolly-primary mt-4 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
          >
            <Lock className="h-4 w-4" />
            <span>เข้าสู่หน้า Admin ดอลลี่</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-24 pb-24 sm:px-6 sm:pt-28 md:pb-10">
      {/* Top Admin Stats Bar */}
      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="glass-dolly rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-[11px] text-[#ffb6d9]">
            <Download className="h-3.5 w-3.5 text-[#ff4d94]" />
            <span>ยอดดาวน์โหลดแอป</span>
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            {downloads.toLocaleString()}
          </p>
        </div>

        <div className="glass-dolly rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-[11px] text-[#ffb6d9]">
            <Users className="h-3.5 w-3.5 text-[#ff4d94]" />
            <span>แฟนคลับที่ทักมา</span>
          </p>
          <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            {threads.length}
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

      {/* Split Private Inbox (Dolly sees everyone; Fans NEVER see each other) */}
      <div className="glass-dolly grid min-h-[62dvh] grid-cols-1 overflow-hidden rounded-[30px] lg:grid-cols-12">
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
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="max-h-[55dvh] divide-y divide-[#ffb6d9]/10 overflow-y-auto">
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
                    ดอลลี่พิมพ์ไทยแล้วระบบแปลส่งกลับอัตโนมัติ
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
