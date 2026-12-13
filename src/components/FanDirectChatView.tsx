"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ImagePlus,
  Languages,
  Lock,
  Send,
  UserRoundPen,
  Video,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import type { PrivateChatMessage, PrivateFanThread } from "@/lib/chat-store";
import {
  compressAvatarFile,
  translateClientText,
} from "@/lib/client-translate";
import { BeautyVideoCallStudio } from "./BeautyVideoCallStudio";

const QUICK_EMOJIS = ["💕", "🔥", "💃", "✨", "🇹🇭", "🥰"];

export function FanDirectChatView() {
  const { user, effectiveFanId } = useAuth();
  const { lang, currentOption } = useLanguage();

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
  const hasBackend = !isStaticExport || Boolean(apiBase);
  const localCacheKey = `vj_dolly_private_chat_${effectiveFanId}`;

  const [messages, setMessages] = useState<PrivateChatMessage[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(localCacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as PrivateChatMessage[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  });
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [showVideoStudio, setShowVideoStudio] = useState(false);
  const [incomingCallFromDolly, setIncomingCallFromDolly] = useState(false);
  const [showOriginals, setShowOriginals] = useState(true);

  const scrollBottomRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const isThai = lang === "th";

  const fetchServerThread = useCallback(async () => {
    if (!hasBackend || !effectiveFanId) return;
    try {
      const res = await fetch(
        `${apiBase}/api/chat?fanId=${encodeURIComponent(effectiveFanId)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = (await res.json()) as { thread?: PrivateFanThread | null };
      if (data.thread?.messages) {
        setMessages(data.thread.messages);
        try {
          window.localStorage.setItem(
            localCacheKey,
            JSON.stringify(data.thread.messages)
          );
        } catch {
          // Ignore
        }
      }
      const sess = data.thread?.callSession;
      setIncomingCallFromDolly(
        Boolean(sess && sess.status === "ringing" && sess.initiatedBy === "dolly")
      );
    } catch {
      // Keep cached messages
    }
  }, [apiBase, effectiveFanId, hasBackend, localCacheKey]);

  // Poll private 1-on-1 thread every 3 seconds when backend is active
  useEffect(() => {
    if (!hasBackend) return;
    const initId = window.setTimeout(() => void fetchServerThread(), 0);
    const id = window.setInterval(() => void fetchServerThread(), 3000);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [fetchServerThread, hasBackend]);

  useEffect(() => {
    scrollBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendPrivateMessage = async (
    textToSend: string,
    imageDataUrl?: string
  ) => {
    const clean = textToSend.trim();
    if (!clean && !imageDataUrl) return;
    setSending(true);

    try {
      if (hasBackend) {
        const res = await fetch(`${apiBase}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fanId: effectiveFanId,
            fanName: user?.name ?? "Dolly's Fan",
            fanAvatar: user?.picture,
            fanLang: lang,
            provider: user?.mode ?? "guest",
            text: clean,
            imageDataUrl,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { thread?: PrivateFanThread };
          if (data.thread?.messages) {
            setMessages(data.thread.messages);
            window.localStorage.setItem(
              localCacheKey,
              JSON.stringify(data.thread.messages)
            );
            setInputText("");
            return;
          }
        }
      }

      // Offline / Static GitHub Pages fallback with real client-side auto-translation to Thai!
      const translatedThai = clean
        ? await translateClientText({
            text: clean,
            sourceLang: lang,
            targetLang: "th",
          })
        : "";

      const localMsg: PrivateChatMessage = {
        id: `local_${Date.now()}`,
        sender: "fan",
        originalText: clean,
        originalLang: lang,
        translatedText: translatedThai || clean,
        targetLang: "th",
        imageDataUrl,
        createdAt: new Date().toISOString(),
      };

      const nextList = [...messages, localMsg];
      setMessages(nextList);
      try {
        window.localStorage.setItem(localCacheKey, JSON.stringify(nextList));
      } catch {
        // Ignore
      }
      setInputText("");
    } finally {
      setSending(false);
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file);
      await sendPrivateMessage(inputText, dataUrl);
    } catch {
      // Ignore invalid image
    }
  };

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-4xl flex-col sm:p-4">
      <div className="glass-dolly flex flex-1 flex-col overflow-hidden rounded-none border-0 sm:rounded-[30px] sm:border">
        {/* Messenger Top Header (1-on-1 with VJ Dolly ONLY) */}
        <div className="flex items-center justify-between gap-2.5 border-b border-[#ffb6d9]/14 bg-[#14101c]/95 px-3 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label={isThai ? "กลับหน้าแรก" : "Back to home"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#ffb6d9]/18 bg-[#1a1424] text-[#ffd6e9] transition-colors hover:border-[#ff4d94] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-[#ff4d94]">
              <Image
                src={PROFILE_CONFIG.heroAssets.avatar}
                alt="VJ Dolly"
                fill
                sizes="40px"
                className="object-cover object-top"
              />
              <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-[#14101c] bg-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate font-[family-name:var(--font-display)] text-base font-bold text-[#fff5f9] sm:text-lg">
                  VJ Dolly Direct
                </h1>
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#ffb6d9]" />
              </div>
              <p className="truncate text-[11px] text-[#ffb6d9]">
                {currentOption.flag} {lang.toUpperCase()} ↔ 🇹🇭 TH Auto-Translate •{" "}
                {isThai ? "แชทส่วนตัวกับดอลลี่เท่านั้น" : "Private 1-on-1 only"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="chat-toggle-originals-btn"
              type="button"
              onClick={() => setShowOriginals((v) => !v)}
              className={`hidden items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium sm:inline-flex ${
                showOriginals
                  ? "border-[#ff4d94]/50 bg-[#ff4d94]/16 text-[#ffd6e9]"
                  : "border-[#ffb6d9]/18 text-[#a994a0]"
              }`}
              title="Toggle dual-language translation display"
            >
              <Languages className="h-3.5 w-3.5" />
              <span>Dual</span>
            </button>

            <Link
              href="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#1a1424] text-[#ffd6e9] hover:border-[#ff4d94]"
              title={isThai ? "แก้ไขโปรไฟล์ของคุณ" : "Edit your profile"}
            >
              <UserRoundPen className="h-4 w-4" />
            </Link>

            <button
              id="chat-open-video-call-btn"
              type="button"
              onClick={() => setShowVideoStudio(true)}
              className="btn-dolly-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold"
            >
              <Video className="h-4 w-4" />
              <span className="hidden sm:inline">
                {isThai ? "วิดีโอคอล" : "Video Call"}
              </span>
            </button>
          </div>
        </div>

        {/* Strict Privacy Notice Strip */}
        <div className="border-b border-[#ffb6d9]/10 bg-[#ff4d94]/8 px-4 py-2 text-center text-[11px] text-[#ffd6e9]">
          🔒{" "}
          {isThai
            ? "ห้องแชทนี้เชื่อมต่อตรงกับ VJ Dolly เท่านั้น — แฟนคลับคนอื่นจะมองไม่เห็นคุณ และข้อความจะถูกแปลภาษาให้อัตโนมัติ"
            : "Strictly private 1-on-1 with VJ Dolly — no other users can see you or message you. Messages auto-translate between your language and Thai!"}
        </div>

        {/* Pulsing Incoming Video Call Banner from VJ Dolly */}
        {incomingCallFromDolly && !showVideoStudio && (
          <div className="flex items-center justify-between gap-3 border-b border-[#ff4d94]/50 bg-gradient-to-r from-[#ff2e88]/35 via-[#ff4d94]/25 to-[#ff2e88]/35 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-3 w-3 animate-ping rounded-full bg-[#ff4d94]" />
              <p className="text-xs font-bold text-white sm:text-sm">
                {isThai
                  ? "📞 VJ Dolly กำลังวิดีโอคอลหาคุณ!"
                  : "📞 VJ Dolly is calling you on Video Call!"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowVideoStudio(true)}
              className="btn-dolly-primary inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold"
            >
              <Video className="h-3.5 w-3.5" />
              <span>{isThai ? "รับสายเลย" : "Answer Call"}</span>
            </button>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-5 sm:px-6">
          {/* Welcome Message from Dolly */}
          <div className="flex items-end gap-2.5">
            <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#ffb6d9]/40">
              <Image
                src={PROFILE_CONFIG.heroAssets.avatar}
                alt="VJ Dolly"
                fill
                sizes="32px"
                className="object-cover object-top"
              />
            </div>
            <div className="max-w-[82%] rounded-[22px] rounded-bl-md border border-[#ffb6d9]/16 bg-[#181322] px-4 py-3 text-sm text-[#fff5f9]">
              <p>
                {isThai
                  ? `สวัสดีค่า ${user?.name ?? "ที่รัก"} 💕 ทักคุยกับดอลลี่ตรงนี้ได้เลยน้า หรือกดปุ่มกล้องด้านบนเพื่อเปิดกล้อง Beauty + วิดีโอคอลแบบมีซับแปลสดได้เลย!`
                  : `Hi ${user?.name ?? "there"} 💕 You can message me privately here in ${currentOption.nativeName} — I'll read it in Thai automatically, and my replies translate straight back to you! Tap Video Call above anytime for Beauty Camera + live translated subtitles.`}
              </p>
            </div>
          </div>

          {messages.map((msg) => {
            const isFan = msg.sender === "fan";
            // For fan: their own message shows originalText primarily; Dolly's reply shows translatedText in fan's language!
            const primaryText = isFan
              ? msg.originalText
              : msg.translatedText || msg.originalText;
            const secondaryText = isFan
              ? msg.translatedText !== msg.originalText
                ? `🇹🇭 → Dolly: ${msg.translatedText}`
                : null
              : msg.originalText !== msg.translatedText
                ? `🇹🇭 Original: ${msg.originalText}`
                : null;

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2.5 ${
                  isFan ? "justify-end" : "justify-start"
                }`}
              >
                {!isFan && (
                  <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#ffb6d9]/40">
                    <Image
                      src={PROFILE_CONFIG.heroAssets.avatar}
                      alt="VJ Dolly"
                      fill
                      sizes="32px"
                      className="object-cover object-top"
                    />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-[22px] px-4 py-3 text-sm ${
                    isFan
                      ? "rounded-br-md bg-gradient-to-br from-[#ff4d94] to-[#e11d74] text-white shadow-[0_10px_24px_-10px_rgba(255,46,136,0.75)]"
                      : "rounded-bl-md border border-[#ffb6d9]/18 bg-[#181322] text-[#fff5f9]"
                  }`}
                >
                  {msg.imageDataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={msg.imageDataUrl}
                      alt="Shared in chat"
                      className="mb-2 max-h-56 rounded-xl object-cover"
                    />
                  )}
                  {primaryText && (
                    <p className="leading-relaxed whitespace-pre-wrap">
                      {primaryText}
                    </p>
                  )}
                  {showOriginals && secondaryText && (
                    <p
                      className={`mt-1.5 border-t pt-1 text-[11px] ${
                        isFan
                          ? "border-white/20 text-pink-100/90"
                          : "border-[#ffb6d9]/15 text-[#cbb6c2]"
                      }`}
                    >
                      {secondaryText}
                    </p>
                  )}
                  <p
                    className={`mt-1 text-right text-[10px] ${
                      isFan ? "text-pink-100/75" : "text-[#8e7a86]"
                    }`}
                  >
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={scrollBottomRef} />
        </div>

        {/* Quick Emoji Bar + Composer */}
        <div className="border-t border-[#ffb6d9]/14 bg-[#120e1a]/95 px-3 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:p-4">
          <div className="mb-2 flex items-center gap-1.5 overflow-x-auto">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setInputText((prev) => `${prev}${emoji}`)}
                className="rounded-full border border-[#ffb6d9]/14 bg-[#191424] px-2.5 py-1 text-xs hover:border-[#ff4d94]/50"
              >
                {emoji}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrivateMessage(inputText);
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#ffb6d9]/20 bg-[#181322] text-[#ffb6d9] hover:border-[#ff4d94]"
              title="Send photo"
            >
              <ImagePlus className="h-4.5 w-4.5" />
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleImagePick(e)}
              className="hidden"
            />

            <input
              id="fan-chat-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isThai
                  ? "พิมพ์ข้อความส่งถึง VJ Dolly..."
                  : `Message VJ Dolly in ${currentOption.nativeName} (auto-translates to Thai)...`
              }
              className="flex-1 rounded-full border border-[#ffb6d9]/20 bg-[#181322] px-4 py-2.5 text-sm text-white placeholder-[#8e7a86] focus:border-[#ff4d94] focus:outline-none"
            />

            <button
              id="fan-chat-send-btn"
              type="submit"
              disabled={sending || !inputText.trim()}
              className="btn-dolly-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* 1-on-1 Beauty Camera & Live Translated Video Call Studio */}
      <BeautyVideoCallStudio
        open={showVideoStudio}
        role="fan"
        fanId={effectiveFanId}
        fanName={user?.name ?? "Dolly's Fan"}
        fanLang={lang}
        onClose={() => setShowVideoStudio(false)}
      />
    </div>
  );
}
