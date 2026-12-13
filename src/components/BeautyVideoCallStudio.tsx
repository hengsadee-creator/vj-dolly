"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  Captions,
  FlipHorizontal2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  SlidersHorizontal,
  Sparkles,
  SwitchCamera,
  Video,
  VideoOff,
  X,
} from "lucide-react";
import type { SupportedLang } from "@/i18n/types";
import type { LiveCallSubtitle } from "@/lib/chat-store";
import { translateClientText } from "@/lib/client-translate";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart?: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SPEECH_LOCALE_MAP: Record<SupportedLang, string> = {
  en: "en-US",
  th: "th-TH",
  zh: "zh-CN",
  "zh-TW": "zh-TW",
  ja: "ja-JP",
  ko: "ko-KR",
  vi: "vi-VN",
  id: "id-ID",
  ms: "ms-MY",
  tl: "fil-PH",
  es: "es-ES",
  lo: "lo-LA",
};

interface BeautyVideoCallStudioProps {
  open: boolean;
  role: "fan" | "dolly";
  fanId: string;
  fanName: string;
  fanLang: SupportedLang;
  adminPin?: string;
  onClose: () => void;
}

export function BeautyVideoCallStudio({
  open,
  role,
  fanId,
  fanName,
  fanLang,
  adminPin,
  onClose,
}: BeautyVideoCallStudioProps) {
  const rawVideoRef = useRef<HTMLVideoElement>(null);
  const beautyCanvasRef = useRef<HTMLCanvasElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [mirror, setMirror] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [showSliders, setShowSliders] = useState(true);

  // Beauty Filter Controls (0..100)
  const [skinSmooth, setSkinSmooth] = useState(55);
  const [glowBright, setGlowBright] = useState(35);
  const [pinkTint, setPinkTint] = useState(28);

  // Call & Live Speech Subtitle State
  const [callState, setCallState] = useState<
    "preview" | "ringing" | "active" | "ended"
  >("preview");
  const [subtitlesOn, setSubtitlesOn] = useState(true);
  const [speechListening, setSpeechListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [subtitles, setSubtitles] = useState<LiveCallSubtitle[]>([]);
  const [quickSay, setQuickSay] = useState("");

  const beautyRef = useRef({ skinSmooth, glowBright, pinkTint, mirror });
  useEffect(() => {
    beautyRef.current = { skinSmooth, glowBright, pinkTint, mirror };
  }, [skinSmooth, glowBright, pinkTint, mirror]);

  const speakerLang: SupportedLang = role === "dolly" ? "th" : fanLang;
  const targetLang: SupportedLang = role === "dolly" ? fanLang : "th";

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
  const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
  const hasBackend = !isStaticExport || Boolean(apiBase);

  const publishSubtitle = useCallback(
    async (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;

      const translated = await translateClientText({
        text: clean,
        sourceLang: speakerLang,
        targetLang,
      });

      const localSub: LiveCallSubtitle = {
        id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        speaker: role,
        originalText: clean,
        translatedText: translated,
        sourceLang: speakerLang,
        targetLang,
        createdAt: new Date().toISOString(),
      };

      setSubtitles((prev) => [...prev.slice(-12), localSub]);

      if (hasBackend && (callState === "ringing" || callState === "active")) {
        try {
          await fetch(`${apiBase}/api/call`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
            },
            body: JSON.stringify({
              action: "subtitle",
              fanId,
              speaker: role,
              text: clean,
              sourceLang: speakerLang,
            }),
          });
        } catch {
          // Local subtitle already displayed
        }
      }
    },
    [adminPin, apiBase, callState, fanId, hasBackend, role, speakerLang, targetLang]
  );

  // Start Camera + 60fps Real-Time Beauty Canvas Pipeline
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCameraError(
            "Camera requires HTTPS and a modern mobile/desktop browser."
          );
          return;
        }
        setCameraError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            width: { ideal: 720 },
            height: { ideal: 1280 },
          },
          audio: true,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (rawVideoRef.current) {
          rawVideoRef.current.srcObject = stream;
          await rawVideoRef.current.play().catch(() => {});
        }
        setCameraReady(true);

        // Real-time Beauty Filter Render Loop (Skin Smooth + Bright Glow + Dolly Rose Tint)
        const renderLoop = () => {
          if (cancelled) return;
          const video = rawVideoRef.current;
          const canvas = beautyCanvasRef.current;
          if (video && canvas && video.readyState >= 2) {
            const w = video.videoWidth || 720;
            const h = video.videoHeight || 960;
            if (canvas.width !== w || canvas.height !== h) {
              canvas.width = w;
              canvas.height = h;
            }
            const ctx = canvas.getContext("2d");
            if (ctx) {
              const {
                skinSmooth: smooth,
                glowBright: bright,
                pinkTint: pink,
                mirror: isMirrored,
              } = beautyRef.current;

              ctx.save();
              if (isMirrored) {
                ctx.translate(w, 0);
                ctx.scale(-1, 1);
              }

              // Base crisp frame with luminance boost & subtle saturation
              const brightnessVal = 1 + bright * 0.0032;
              const contrastVal = 1 - smooth * 0.0012 + bright * 0.0008;
              const saturateVal = 1 + pink * 0.0022;
              ctx.filter = `brightness(${brightnessVal.toFixed(3)}) contrast(${contrastVal.toFixed(3)}) saturate(${saturateVal.toFixed(3)})`;
              ctx.drawImage(video, 0, 0, w, h);

              // Skin-smoothing soft-focus luminance overlay (preserves crisp facial features!)
              if (smooth > 0) {
                ctx.globalAlpha = Math.min(0.46, smooth * 0.0046);
                ctx.filter = `blur(${(1.2 + smooth * 0.032).toFixed(2)}px) brightness(${(brightnessVal + 0.04).toFixed(3)})`;
                ctx.drawImage(video, 0, 0, w, h);
                ctx.globalAlpha = 1;
              }

              // Signature Dolly Rose-Pink soft glow tint
              if (pink > 0) {
                ctx.filter = "none";
                ctx.globalCompositeOperation = "soft-light";
                ctx.fillStyle = `rgba(255, 145, 195, ${(pink * 0.0032).toFixed(3)})`;
                ctx.fillRect(0, 0, w, h);
                ctx.globalCompositeOperation = "source-over";
              }

              ctx.restore();
            }
          }
          rafRef.current = window.requestAnimationFrame(renderLoop);
        };
        rafRef.current = window.requestAnimationFrame(renderLoop);
      } catch {
        setCameraError(
          "Could not access camera/microphone. Please allow permission in your browser."
        );
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
      setCameraReady(false);
      setSpeechListening(false);
    };
  }, [facingMode, open]);

  // Live Speech Recognition for Real-Time Translated Voice Subtitles
  useEffect(() => {
    if (!open || !subtitlesOn || !micOn) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
      return;
    }

    const SpeechCtor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!SpeechCtor) return;

    let active = true;
    const rec = new SpeechCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = SPEECH_LOCALE_MAP[speakerLang] ?? "en-US";

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0]?.transcript ?? "";
        if (event.results[i].isFinal) {
          setInterimText("");
          void publishSubtitle(chunk);
        } else {
          interim += chunk;
        }
      }
      if (interim) setInterimText(interim);
    };

    rec.onerror = () => {
      setSpeechListening(false);
    };

    rec.onend = () => {
      if (active) {
        try {
          rec.start();
        } catch {
          setSpeechListening(false);
        }
      }
    };

    rec.onstart = () => {
      if (active) setSpeechListening(true);
    };

    try {
      rec.start();
      recognitionRef.current = rec;
    } catch {
      // Browser blocked speech recognition start
    }

    return () => {
      active = false;
      try {
        rec.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    };
  }, [micOn, open, publishSubtitle, speakerLang, subtitlesOn]);

  // Poll remote call signaling & remote live subtitles while ringing/active
  useEffect(() => {
    if (!open || !hasBackend || (callState !== "ringing" && callState !== "active")) {
      return;
    }
    let active = true;
    const pollCall = async () => {
      try {
        const res = await fetch(
          `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          callSession?: {
            status: "idle" | "ringing" | "active" | "ended";
            answerSdp?: string;
            subtitles?: LiveCallSubtitle[];
          } | null;
        };
        const sess = data.callSession;
        if (!sess) return;

        if (sess.status === "active" && callState === "ringing") {
          setCallState("active");
          if (sess.answerSdp && pcRef.current && !pcRef.current.currentRemoteDescription) {
            await pcRef.current
              .setRemoteDescription(JSON.parse(sess.answerSdp))
              .catch(() => {});
          }
        } else if (sess.status === "ended") {
          setCallState("ended");
        }

        if (sess.subtitles && sess.subtitles.length > 0) {
          setSubtitles(sess.subtitles.slice(-12));
        }
      } catch {
        // Keep polling
      }
    };

    const id = window.setInterval(() => void pollCall(), 2000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [apiBase, callState, fanId, hasBackend, open]);

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const toggleVideo = () => {
    const next = !videoOn;
    setVideoOn(next);
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const takeBeautySnapshot = () => {
    const canvas = beautyCanvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `vj-dolly-beauty-${Date.now()}.jpg`;
    link.href = canvas.toDataURL("image/jpeg", 0.92);
    link.click();
  };

  const startOrAcceptVideoCall = async () => {
    setCallState(role === "dolly" ? "active" : "ringing");

    // Prepare WebRTC PeerConnection using the Beauty-filtered Canvas stream!
    try {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });
      pcRef.current = pc;

      const beautyStream = beautyCanvasRef.current?.captureStream(30);
      beautyStream?.getVideoTracks().forEach((track) => {
        pc.addTrack(track, beautyStream);
      });
      streamRef.current?.getAudioTracks().forEach((track) => {
        pc.addTrack(track, streamRef.current!);
      });

      pc.ontrack = (ev) => {
        if (remoteVideoRef.current && ev.streams[0]) {
          remoteVideoRef.current.srcObject = ev.streams[0];
        }
      };

      if (!hasBackend) return;

      if (role === "fan") {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await fetch(`${apiBase}/api/call`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "request",
            fanId,
            fanName,
            fanLang,
            sdp: JSON.stringify(offer),
          }),
        });
      } else {
        // Dolly Admin accepting fan's incoming call
        const callRes = await fetch(
          `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}`,
          { cache: "no-store" }
        );
        const callData = (await callRes.json()) as {
          callSession?: { offerSdp?: string } | null;
        };
        let answerSdp: string | undefined;
        if (callData.callSession?.offerSdp) {
          await pc.setRemoteDescription(JSON.parse(callData.callSession.offerSdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          answerSdp = JSON.stringify(answer);
        }
        await fetch(`${apiBase}/api/call`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
          },
          body: JSON.stringify({
            action: "accept",
            fanId,
            sdp: answerSdp,
          }),
        });
      }
    } catch {
      // Beauty preview & live subtitles remain fully usable even without remote peer
    }
  };

  const endCall = async () => {
    setCallState("ended");
    if (hasBackend) {
      void fetch(`${apiBase}/api/call`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
        },
        body: JSON.stringify({ action: "end", fanId }),
      }).catch(() => {});
    }
    onClose();
  };

  const latestSub = subtitles[subtitles.length - 1];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="beauty-video-call-studio"
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col bg-[#08060c]/96 backdrop-blur-2xl"
        >
          {/* Hidden raw camera element fed into Beauty Canvas */}
          <video
            ref={rawVideoRef}
            playsInline
            muted
            autoPlay
            className="hidden"
          />

          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-[#ffb6d9]/14 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ff4d94]/22 text-[#ff4d94]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-[#fff5f9]">
                  {role === "dolly"
                    ? `Dolly Beauty Call • ${fanName}`
                    : "VJ Dolly Beauty Video Call Studio"}
                </p>
                <p className="text-[11px] text-[#ffb6d9]">
                  {callState === "ringing"
                    ? "Ringing VJ Dolly..."
                    : callState === "active"
                      ? "1-on-1 Live Video Call Connected"
                      : "Beauty Camera Preview • Live Voice Translation Ready"}
                  {" • "}
                  {speakerLang.toUpperCase()} ↔ {targetLang.toUpperCase()}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Video Studio"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#16121e] text-[#fff5f9] hover:border-[#ff4d94]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Center Video Stage */}
          <div className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center overflow-hidden p-3 sm:p-5">
            <div className="relative h-full max-h-[66vh] w-full max-w-md overflow-hidden rounded-[30px] border border-[#ffb6d9]/26 bg-[#110d17] shadow-[0_28px_80px_-20px_rgba(255,46,136,0.35)] sm:max-w-lg">
              {cameraError ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <Camera className="h-10 w-10 text-[#ff4d94]" />
                  <p className="mt-3 text-sm font-medium text-[#fff5f9]">
                    {cameraError}
                  </p>
                </div>
              ) : (
                <>
                  <canvas
                    ref={beautyCanvasRef}
                    className={`h-full w-full object-cover ${
                      videoOn ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  {!cameraReady && (
                    <div className="absolute inset-0 flex items-center justify-center text-xs text-[#ffb6d9]">
                      Starting Beauty Camera...
                    </div>
                  )}
                </>
              )}

              {/* Remote Participant PIP Video (when WebRTC peer connects) */}
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="pointer-events-none absolute top-3 right-3 h-28 w-20 rounded-2xl border border-[#ffb6d9]/40 bg-[#09090d]/80 object-cover opacity-0 data-[active=true]:opacity-100"
                data-active={callState === "active"}
              />

              {/* Live Speech Listening Badge */}
              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/25 bg-[#09090d]/70 px-3 py-1 text-[10px] font-semibold text-[#ffd6e9] backdrop-blur-md">
                  <Sparkles className="h-3 w-3 text-[#ff4d94]" />
                  Beauty {skinSmooth}%
                </span>
                {subtitlesOn && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d94]/40 bg-[#ff4d94]/25 px-3 py-1 text-[10px] font-semibold text-white backdrop-blur-md">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        speechListening
                          ? "animate-ping bg-emerald-300"
                          : "bg-[#ffb6d9]"
                      }`}
                    />
                    CC Live {speakerLang.toUpperCase()} → {targetLang.toUpperCase()}
                  </span>
                )}
              </div>

              {/* REAL-TIME TRANSLATED LIVE SUBTITLE OVERLAY */}
              {subtitlesOn && (latestSub || interimText) && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 space-y-1.5">
                  {interimText && (
                    <div className="rounded-xl bg-[#09090d]/70 px-3 py-1.5 text-center text-xs text-[#ffd6e9] backdrop-blur-md">
                      🎙️ {interimText}...
                    </div>
                  )}
                  {latestSub && (
                    <div className="rounded-2xl border border-[#ff4d94]/40 bg-[#09090d]/82 px-4 py-2.5 text-center shadow-xl backdrop-blur-lg">
                      <p className="text-sm font-bold text-[#fff5f9] sm:text-base">
                        {latestSub.translatedText}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#cbb6c2]">
                        {latestSub.speaker === "dolly" ? "VJ Dolly" : fanName}:{" "}
                        {latestSub.originalText}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Manual Voice-Caption Input (works on every device including iOS Safari!) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickSay.trim()) return;
                void publishSubtitle(quickSay);
                setQuickSay("");
              }}
              className="mt-3 flex w-full max-w-lg items-center gap-2"
            >
              <input
                type="text"
                value={quickSay}
                onChange={(e) => setQuickSay(e.target.value)}
                placeholder={
                  role === "dolly"
                    ? "พิมพ์ซับแปลสด (ไทย → ภาษาแฟนคลับ)..."
                    : "Speak into mic or type live translated caption..."
                }
                className="flex-1 rounded-full border border-[#ffb6d9]/20 bg-[#14101c] px-4 py-2 text-xs text-white placeholder-[#8e7a86] focus:border-[#ff4d94] focus:outline-none"
              />
              <button
                type="submit"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff4d94] text-white"
                aria-label="Send live subtitle"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Collapsible Beauty Sliders */}
            {showSliders && (
              <div className="mt-3 grid w-full max-w-lg grid-cols-3 gap-2.5 rounded-2xl border border-[#ffb6d9]/16 bg-[#14101c]/90 p-3 text-[11px]">
                <label className="flex flex-col gap-1">
                  <span className="flex justify-between text-[#ffd6e9]">
                    <span>หน้าเนียน</span>
                    <span>{skinSmooth}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={skinSmooth}
                    onChange={(e) => setSkinSmooth(Number(e.target.value))}
                    className="accent-[#ff4d94]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="flex justify-between text-[#ffd6e9]">
                    <span>ผิวใสสว่าง</span>
                    <span>{glowBright}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={glowBright}
                    onChange={(e) => setGlowBright(Number(e.target.value))}
                    className="accent-[#ff4d94]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="flex justify-between text-[#ffd6e9]">
                    <span>โทนชมพู</span>
                    <span>{pinkTint}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={pinkTint}
                    onChange={(e) => setPinkTint(Number(e.target.value))}
                    className="accent-[#ff4d94]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Bottom Call Control Dock */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 border-t border-[#ffb6d9]/14 bg-[#0d0a12]/95 px-4 py-3.5">
            <button
              type="button"
              onClick={toggleMic}
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                micOn
                  ? "border-[#ffb6d9]/22 bg-[#1a1424] text-white"
                  : "border-rose-500 bg-rose-500/25 text-rose-200"
              }`}
              title="Toggle Microphone"
            >
              {micOn ? <Mic className="h-4.5 w-4.5" /> : <MicOff className="h-4.5 w-4.5" />}
            </button>

            <button
              type="button"
              onClick={toggleVideo}
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                videoOn
                  ? "border-[#ffb6d9]/22 bg-[#1a1424] text-white"
                  : "border-rose-500 bg-rose-500/25 text-rose-200"
              }`}
              title="Toggle Camera"
            >
              {videoOn ? (
                <Video className="h-4.5 w-4.5" />
              ) : (
                <VideoOff className="h-4.5 w-4.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setFacingMode((m) => (m === "user" ? "environment" : "user"))
              }
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#1a1424] text-white"
              title="Switch Camera"
            >
              <SwitchCamera className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setMirror((v) => !v)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#1a1424] text-white"
              title="Mirror Flip"
            >
              <FlipHorizontal2 className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setSubtitlesOn((v) => !v)}
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                subtitlesOn
                  ? "border-[#ff4d94] bg-[#ff4d94]/25 text-[#ffd6e9]"
                  : "border-[#ffb6d9]/22 bg-[#1a1424] text-[#9e8a96]"
              }`}
              title="Live Translated Subtitles"
            >
              <Captions className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => setShowSliders((v) => !v)}
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                showSliders
                  ? "border-[#ff4d94] bg-[#ff4d94]/25 text-[#ffd6e9]"
                  : "border-[#ffb6d9]/22 bg-[#1a1424] text-[#9e8a96]"
              }`}
              title="Beauty Sliders"
            >
              <SlidersHorizontal className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={takeBeautySnapshot}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#1a1424] text-white"
              title="Take Beauty Snapshot"
            >
              <Camera className="h-4.5 w-4.5" />
            </button>

            {callState === "preview" || callState === "ended" ? (
              <button
                id="start-video-call-btn"
                type="button"
                onClick={() => void startOrAcceptVideoCall()}
                className="btn-dolly-primary inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-bold"
              >
                <PhoneCall className="h-4 w-4" />
                <span>
                  {role === "dolly" ? "Accept & Connect" : "Call VJ Dolly"}
                </span>
              </button>
            ) : (
              <button
                id="end-video-call-btn"
                type="button"
                onClick={() => void endCall()}
                className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-5 py-3 text-xs font-bold text-white hover:bg-rose-500"
              >
                <PhoneOff className="h-4 w-4" />
                <span>End Call</span>
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
