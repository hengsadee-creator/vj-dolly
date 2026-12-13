"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  Captions,
  FlipHorizontal2,
  Heart,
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
  const chatFeedRef = useRef<HTMLDivElement>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [mirror, setMirror] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [showSliders, setShowSliders] = useState(false);
  const [heartCount, setHeartCount] = useState(0);

  // Beauty Filter Controls (0..100)
  const [skinSmooth, setSkinSmooth] = useState(55);
  const [glowBright, setGlowBright] = useState(35);
  const [pinkTint, setPinkTint] = useState(28);

  // Call & TikTok LIVE-style Scrolling Chat/Subtitle Feed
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

  useEffect(() => {
    if (chatFeedRef.current) {
      chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
    }
  }, [subtitles.length, interimText]);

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

      setSubtitles((prev) => [...prev.slice(-24), localSub]);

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

  // Start Camera in TRUE Unzoomed Full-Frame 9:16 (NO digital zoom, NO forced crop!)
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

        // Request native 9:16 portrait framing with NO digital zoom
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode,
            aspectRatio: { ideal: 9 / 16 },
            width: { ideal: 1080 },
            height: { ideal: 1920 },
          },
          audio: true,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        // Explicitly lock zoom to 1x if device camera supports zoom constraint
        const videoTrack = stream.getVideoTracks()[0];
        try {
          const caps = videoTrack?.getCapabilities?.() as
            | { zoom?: { min?: number } }
            | undefined;
          if (caps?.zoom?.min !== undefined) {
            await videoTrack.applyConstraints({
              advanced: [{ zoom: caps.zoom.min } as MediaTrackConstraintSet],
            });
          }
        } catch {
          // Device does not expose optical/digital zoom constraint
        }

        streamRef.current = stream;
        if (rawVideoRef.current) {
          rawVideoRef.current.srcObject = stream;
          await rawVideoRef.current.play().catch(() => {});
        }
        setCameraReady(true);

        // Real-time 60fps Unzoomed Canvas Beauty Filter Loop (exact native frame dimensions!)
        const renderLoop = () => {
          if (cancelled) return;
          const video = rawVideoRef.current;
          const canvas = beautyCanvasRef.current;
          if (video && canvas && video.readyState >= 2) {
            const w = video.videoWidth || 720;
            const h = video.videoHeight || 1280;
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

              const brightnessVal = 1 + bright * 0.0032;
              const contrastVal = 1 - smooth * 0.0012 + bright * 0.0008;
              const saturateVal = 1 + pink * 0.0022;
              ctx.filter = `brightness(${brightnessVal.toFixed(3)}) contrast(${contrastVal.toFixed(3)}) saturate(${saturateVal.toFixed(3)})`;
              ctx.drawImage(video, 0, 0, w, h);

              if (smooth > 0) {
                ctx.globalAlpha = Math.min(0.46, smooth * 0.0046);
                ctx.filter = `blur(${(1.2 + smooth * 0.032).toFixed(2)}px) brightness(${(brightnessVal + 0.04).toFixed(3)})`;
                ctx.drawImage(video, 0, 0, w, h);
                ctx.globalAlpha = 1;
              }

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

    const SpeechCtor =
      (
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

    rec.onstart = () => {
      if (active) setSpeechListening(true);
    };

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

  const appliedIceRef = useRef<Set<string>>(new Set());
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [swapPip, setSwapPip] = useState(false);
  const [connectionLabel, setConnectionLabel] = useState<string>("พร้อมโทร");

  // Poll remote call signaling, Trickle ICE candidates & live subtitles while ringing/active
  useEffect(() => {
    if (
      !open ||
      !hasBackend ||
      (callState !== "ringing" && callState !== "active")
    ) {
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
            initiatedBy?: "fan" | "dolly";
            offerSdp?: string;
            answerSdp?: string;
            fanCandidates?: string[];
            dollyCandidates?: string[];
            subtitles?: LiveCallSubtitle[];
          } | null;
        };
        const sess = data.callSession;
        if (!sess) return;

        const pc = pcRef.current;

        if (sess.status === "active" && callState === "ringing") {
          setCallState("active");
          setConnectionLabel("กำลังเชื่อมต่อสัญญาณ...");
          if (sess.answerSdp && pc && !pc.currentRemoteDescription) {
            await pc
              .setRemoteDescription(
                new RTCSessionDescription(JSON.parse(sess.answerSdp))
              )
              .catch(() => {});
          }
        } else if (sess.status === "ended") {
          setCallState("ended");
          setRemoteConnected(false);
          setConnectionLabel("อีกฝั่งวางสายแล้ว");
        }

        // Apply remote Trickle ICE candidates once remote description is set
        if (pc && pc.remoteDescription) {
          const remoteCands =
            role === "dolly"
              ? (sess.fanCandidates ?? [])
              : (sess.dollyCandidates ?? []);
          for (const rawCand of remoteCands) {
            if (!rawCand || appliedIceRef.current.has(rawCand)) continue;
            appliedIceRef.current.add(rawCand);
            try {
              await pc.addIceCandidate(
                new RTCIceCandidate(JSON.parse(rawCand))
              );
            } catch {
              // Ignore stale or duplicate candidate
            }
          }
        }

        if (sess.subtitles && sess.subtitles.length > 0) {
          setSubtitles(sess.subtitles.slice(-24));
        }
      } catch {
        // Keep polling
      }
    };

    const initId = window.setTimeout(() => void pollCall(), 200);
    const id = window.setInterval(() => void pollCall(), 1200);
    return () => {
      active = false;
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [apiBase, callState, fanId, hasBackend, open, role]);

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
    link.download = `vj-dolly-9x16-${Date.now()}.jpg`;
    link.href = canvas.toDataURL("image/jpeg", 0.94);
    link.click();
  };

  const waitForInitialIceGathering = (pc: RTCPeerConnection) =>
    new Promise<void>((resolve) => {
      if (pc.iceGatheringState === "complete") {
        resolve();
        return;
      }
      const timer = window.setTimeout(() => {
        pc.removeEventListener("icegatheringstatechange", onChange);
        resolve();
      }, 1800);
      const onChange = () => {
        if (pc.iceGatheringState === "complete") {
          window.clearTimeout(timer);
          pc.removeEventListener("icegatheringstatechange", onChange);
          resolve();
        }
      };
      pc.addEventListener("icegatheringstatechange", onChange);
    });

  const handleUnmuteRemote = () => {
    if (!remoteVideoRef.current) return;
    remoteVideoRef.current.muted = false;
    void remoteVideoRef.current
      .play()
      .then(() => setAudioBlocked(false))
      .catch(() => {});
  };

  const startOrAcceptVideoCall = async () => {
    appliedIceRef.current.clear();
    setRemoteConnected(false);
    setAudioBlocked(false);

    // Prime remote <video> element inside the user's click gesture for iOS Safari audio unlock
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.playsInline = true;
    }

    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }

    try {
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
          { urls: "stun:stun2.l.google.com:19302" },
          { urls: "stun:stun.cloudflare.com:3478" },
          {
            urls: "turn:openrelay.metered.ca:80",
            username: "openrelayproject",
            credential: "openrelayproject",
          },
          {
            urls: "turn:openrelay.metered.ca:443",
            username: "openrelayproject",
            credential: "openrelayproject",
          },
          {
            urls: "turn:openrelay.metered.ca:443?transport=tcp",
            username: "openrelayproject",
            credential: "openrelayproject",
          },
        ],
        iceCandidatePoolSize: 6,
      });
      pcRef.current = pc;

      // Capture 30fps Beauty-filtered canvas video; fall back cleanly to raw camera track on older Safari
      let addedVideo = false;
      try {
        const canvas = beautyCanvasRef.current;
        if (canvas && canvas.width > 0 && typeof canvas.captureStream === "function") {
          const beautyStream = canvas.captureStream(30);
          beautyStream.getVideoTracks().forEach((track) => {
            pc.addTrack(track, beautyStream);
            addedVideo = true;
          });
        }
      } catch {
        addedVideo = false;
      }

      if (!addedVideo && streamRef.current) {
        streamRef.current.getVideoTracks().forEach((track) => {
          pc.addTrack(track, streamRef.current!);
        });
      }

      streamRef.current?.getAudioTracks().forEach((track) => {
        pc.addTrack(track, streamRef.current!);
      });

      // Assemble incoming remote peer stream reliably across Chrome/Safari/iOS
      const remoteMedia = new MediaStream();
      remoteStreamRef.current = remoteMedia;

      pc.ontrack = (ev) => {
        const streamToPlay = ev.streams?.[0] ?? remoteMedia;
        if (!ev.streams?.[0] && ev.track) {
          remoteMedia.addTrack(ev.track);
        }
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = streamToPlay;
          void remoteVideoRef.current.play().catch(() => {
            setAudioBlocked(true);
          });
        }
        setRemoteConnected(true);
        setCallState("active");
        setConnectionLabel("เชื่อมต่อแล้ว 🟢 HD");
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setRemoteConnected(true);
          setCallState("active");
          setConnectionLabel("เชื่อมต่อแล้ว 🟢 HD");
        } else if (pc.connectionState === "connecting") {
          setConnectionLabel("กำลังเชื่อมต่อสัญญาณ...");
        } else if (
          pc.connectionState === "disconnected" ||
          pc.connectionState === "failed"
        ) {
          setConnectionLabel("สัญญาณอ่อน • กำลังเชื่อมต่อใหม่...");
        }
      };

      // Send Trickle ICE candidates to Cloud DB signaling route
      pc.onicecandidate = (ev) => {
        if (!ev.candidate || !hasBackend) return;
        void fetch(`${apiBase}/api/call`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
          },
          body: JSON.stringify({
            action: "ice",
            fanId,
            speaker: role,
            candidate: JSON.stringify(ev.candidate.toJSON()),
          }),
        }).catch(() => {});
      };

      if (!hasBackend) {
        setCallState("active");
        setConnectionLabel("โหมดทดสอบกล้อง Beauty");
        return;
      }

      // Check whether the other party is already ringing us!
      const checkRes = await fetch(
        `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}`,
        { cache: "no-store" }
      );
      const checkData = (await checkRes.json()) as {
        callSession?: {
          status?: string;
          initiatedBy?: "fan" | "dolly";
          offerSdp?: string;
          fanCandidates?: string[];
          dollyCandidates?: string[];
        } | null;
      };
      const incoming = checkData.callSession;
      const isIncomingFromPeer = Boolean(
        incoming &&
          incoming.status === "ringing" &&
          incoming.offerSdp &&
          ((role === "dolly" && incoming.initiatedBy !== "dolly") ||
            (role === "fan" && incoming.initiatedBy === "dolly"))
      );

      if (isIncomingFromPeer && incoming?.offerSdp) {
        // ANSWER incoming peer offer
        setCallState("active");
        setConnectionLabel("กำลังรับสาย...");
        await pc.setRemoteDescription(
          new RTCSessionDescription(JSON.parse(incoming.offerSdp))
        );

        // Apply any ICE candidates already gathered by caller
        const initialPeerCands =
          role === "dolly"
            ? (incoming.fanCandidates ?? [])
            : (incoming.dollyCandidates ?? []);
        for (const c of initialPeerCands) {
          if (!c || appliedIceRef.current.has(c)) continue;
          appliedIceRef.current.add(c);
          await pc
            .addIceCandidate(new RTCIceCandidate(JSON.parse(c)))
            .catch(() => {});
        }

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await waitForInitialIceGathering(pc);

        await fetch(`${apiBase}/api/call`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
          },
          body: JSON.stringify({
            action: "accept",
            fanId,
            speaker: role,
            sdp: JSON.stringify(pc.localDescription ?? answer),
          }),
        });
      } else {
        // INITIATE new outgoing call (works for BOTH Fan -> Dolly and Dolly -> Fan!)
        setCallState("ringing");
        setConnectionLabel(
          role === "dolly"
            ? "กำลังโทรหาแฟนคลับ..."
            : "กำลังเรียกสาย VJ Dolly..."
        );
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);
        await waitForInitialIceGathering(pc);

        await fetch(`${apiBase}/api/call`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
          },
          body: JSON.stringify({
            action: "request",
            fanId,
            fanName,
            fanLang,
            speaker: role,
            sdp: JSON.stringify(pc.localDescription ?? offer),
          }),
        });
      }
    } catch {
      setConnectionLabel("ไม่สามารถเริ่มสายได้ ลองกดโทรอีกครั้ง");
    }
  };

  const endCall = async () => {
    setCallState("ended");
    setRemoteConnected(false);
    setAudioBlocked(false);
    setConnectionLabel("วางสายแล้ว");
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (hasBackend) {
      void fetch(`${apiBase}/api/call`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
        },
        body: JSON.stringify({ action: "end", fanId, speaker: role }),
      }).catch(() => {});
    }
    onClose();
  };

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/96 sm:p-4"
        >
          {/* Hidden raw video feed */}
          <video
            ref={rawVideoRef}
            playsInline
            muted
            autoPlay
            className="hidden"
          />

          {/* TRUE 9:16 FULL-HEIGHT TIKTOK LIVE STAGE (ZERO ZOOM / ZERO CROP) */}
          <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-black sm:aspect-[9/16] sm:h-[94dvh] sm:w-auto sm:rounded-[32px] sm:border sm:border-[#ffb6d9]/26 sm:shadow-[0_32px_90px_-18px_rgba(255,46,136,0.45)]">
            {cameraError ? (
              <div className="flex flex-col items-center justify-center p-6 text-center">
                <Camera className="h-10 w-10 text-[#ff4d94]" />
                <p className="mt-3 text-sm font-medium text-[#fff5f9]">
                  {cameraError}
                </p>
              </div>
            ) : (
              <>
                {/* Local Beauty Canvas: Full-screen when previewing/swapped, Corner PIP when remote connected */}
                <canvas
                  ref={beautyCanvasRef}
                  onClick={() => {
                    if (remoteConnected) setSwapPip((v) => !v);
                  }}
                  className={
                    remoteConnected && !swapPip
                      ? "absolute top-16 right-3 z-20 h-36 w-22 cursor-pointer rounded-2xl border border-[#ffb6d9]/55 bg-black/80 object-contain shadow-xl transition-all"
                      : `h-full w-full object-contain transition-opacity ${
                          videoOn ? "opacity-100" : "opacity-0"
                        }`
                  }
                />
                {!cameraReady && (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-[#ffb6d9]">
                    Starting 9:16 Beauty Camera (1x Native)...
                  </div>
                )}
              </>
            )}

            {/* Remote Peer Video: Full-screen unzoomed 9:16 when connected (tap to swap with local Beauty PIP) */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              onClick={() => {
                if (remoteConnected) setSwapPip((v) => !v);
              }}
              className={
                remoteConnected
                  ? swapPip
                    ? "absolute top-16 right-3 z-20 h-36 w-22 cursor-pointer rounded-2xl border border-[#ffb6d9]/55 bg-black/80 object-contain shadow-xl"
                    : "absolute inset-0 z-0 h-full w-full bg-black object-contain"
                  : "pointer-events-none absolute h-1 w-1 opacity-0"
              }
            />

            {/* iOS/Mobile Autoplay Unmute Fallback Pill */}
            {audioBlocked && remoteConnected && (
              <button
                type="button"
                onClick={handleUnmuteRemote}
                className="btn-dolly-primary absolute top-18 left-1/2 z-30 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-extrabold shadow-xl"
              >
                🔊 แตะเพื่อเปิดเสียงอีกฝั่ง
              </button>
            )}

            {/* TOP TIKTOK-STYLE LIVE PILL BAR */}
            <div className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur-md">
                <span
                  className={`h-2 w-2 rounded-full ${
                    remoteConnected
                      ? "bg-emerald-400"
                      : "animate-pulse bg-[#ff4d94]"
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    {role === "dolly" ? `VJ Dolly ↔ ${fanName}` : "VJ Dolly 9:16 Call"}
                  </p>
                  <p className="text-[10px] text-[#ffd6e9]">
                    {connectionLabel} • {speakerLang.toUpperCase()} ↔ {targetLang.toUpperCase()}
                    {speechListening ? " • 🎙️ Live CC" : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {heartCount > 0 && (
                  <span className="rounded-full bg-[#ff4d94]/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                    💕 {heartCount}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Video Studio"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md hover:border-[#ff4d94]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* RIGHT-SIDE VERTICAL TIKTOK ACTION RAIL */}
            <div className="absolute right-2.5 bottom-36 z-20 flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={() => setHeartCount((c) => c + 1)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#ff4d94]/50 bg-black/50 text-[#ff4d94] backdrop-blur-md active:scale-90"
                title="Send Heart"
              >
                <Heart className="h-5 w-5 fill-[#ff4d94]" />
              </button>

              <button
                type="button"
                onClick={() => setShowSliders((v) => !v)}
                className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md ${
                  showSliders
                    ? "border-[#ff4d94] bg-[#ff4d94]/40 text-white"
                    : "border-white/20 bg-black/50 text-[#ffd6e9]"
                }`}
                title="Beauty Sliders"
              >
                <SlidersHorizontal className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => setSubtitlesOn((v) => !v)}
                className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md ${
                  subtitlesOn
                    ? "border-[#ff4d94] bg-[#ff4d94]/40 text-white"
                    : "border-white/20 bg-black/50 text-white/60"
                }`}
                title="Live Translated Subtitles"
              >
                <Captions className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setFacingMode((m) => (m === "user" ? "environment" : "user"))
                }
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md"
                title="Switch Camera"
              >
                <SwitchCamera className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => setMirror((v) => !v)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md"
                title="Mirror Flip"
              >
                <FlipHorizontal2 className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={toggleMic}
                className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md ${
                  micOn
                    ? "border-white/20 bg-black/50 text-white"
                    : "border-rose-500 bg-rose-600/70 text-white"
                }`}
                title="Toggle Mic"
              >
                {micOn ? (
                  <Mic className="h-4.5 w-4.5" />
                ) : (
                  <MicOff className="h-4.5 w-4.5" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleVideo}
                className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md ${
                  videoOn
                    ? "border-white/20 bg-black/50 text-white"
                    : "border-rose-500 bg-rose-600/70 text-white"
                }`}
                title="Toggle Video"
              >
                {videoOn ? (
                  <Video className="h-4.5 w-4.5" />
                ) : (
                  <VideoOff className="h-4.5 w-4.5" />
                )}
              </button>

              <button
                type="button"
                onClick={takeBeautySnapshot}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md"
                title="Snapshot"
              >
                <Camera className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* BOTTOM TIKTOK LIVE EXPANDED FLOATING CHAT & SUBTITLE OVERLAY */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[48%] bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

            <div className="absolute inset-x-3 bottom-3 z-20 flex flex-col gap-2">
              {/* Collapsible Beauty Sliders */}
              {showSliders && (
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#ffb6d9]/25 bg-black/75 p-3 text-[11px] backdrop-blur-xl">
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
                      <span>ผิวใส</span>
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
                      <span>ชมพู</span>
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

              {/* Expanded Scrolling TikTok LIVE-style Chat & Live Voice Subtitles Feed */}
              {subtitlesOn && (
                <div
                  ref={chatFeedRef}
                  className="mr-12 flex max-h-[28dvh] flex-col gap-1.5 overflow-y-auto pr-1"
                >
                  {subtitles.length === 0 && !interimText && (
                    <div className="inline-flex w-fit items-center gap-1.5 rounded-2xl bg-black/45 px-3 py-1.5 text-xs text-[#ffd6e9] backdrop-blur-md">
                      <Sparkles className="h-3.5 w-3.5 text-[#ff4d94]" />
                      <span>
                        พูดใส่ไมค์หรือพิมพ์ด้านล่าง — แปลซับสด {speakerLang.toUpperCase()} →{" "}
                        {targetLang.toUpperCase()} ทันที!
                      </span>
                    </div>
                  )}

                  {subtitles.map((sub) => (
                    <div
                      key={sub.id}
                      className="w-fit max-w-[95%] rounded-2xl border border-white/10 bg-black/55 px-3.5 py-2 backdrop-blur-md"
                    >
                      <p className="text-xs leading-snug text-white sm:text-sm">
                        <span className="mr-1.5 font-bold text-[#ff8dbd]">
                          {sub.speaker === "dolly" ? "VJ Dolly 💕" : fanName}
                        </span>
                        <span className="font-semibold">
                          {sub.translatedText}
                        </span>
                      </p>
                      {sub.originalText !== sub.translatedText && (
                        <p className="mt-0.5 text-[10px] text-white/65">
                          {sub.originalText}
                        </p>
                      )}
                    </div>
                  ))}

                  {interimText && (
                    <div className="w-fit rounded-2xl bg-[#ff4d94]/35 px-3 py-1.5 text-xs text-white backdrop-blur-md">
                      🎙️ {interimText}...
                    </div>
                  )}
                </div>
              )}

              {/* Bottom TikTok-Style Chat Input + 1-Tap Call / End Button */}
              <div className="flex items-center gap-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!quickSay.trim()) return;
                    void publishSubtitle(quickSay);
                    setQuickSay("");
                  }}
                  className="flex flex-1 items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1.5 backdrop-blur-xl"
                >
                  <input
                    type="text"
                    value={quickSay}
                    onChange={(e) => setQuickSay(e.target.value)}
                    placeholder={
                      role === "dolly"
                        ? "พิมพ์คุย / แปลซับสดให้แฟน..."
                        : "Add comment / live translated subtitle..."
                    }
                    className="w-full bg-transparent px-1 text-xs text-white placeholder-white/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff4d94] text-white"
                    aria-label="Send live chat"
                  >
                    <Send className="h-3 w-3" />
                  </button>
                </form>

                {callState === "preview" || callState === "ended" ? (
                  <button
                    id="start-video-call-btn"
                    type="button"
                    disabled={!cameraReady && !cameraError}
                    onClick={() => void startOrAcceptVideoCall()}
                    className="btn-dolly-primary inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold disabled:opacity-50"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    <span>
                      {!cameraReady && !cameraError
                        ? "กำลังเปิดกล้อง..."
                        : role === "dolly"
                          ? "โทร / รับสาย"
                          : "โทรหา / รับสาย Dolly"}
                    </span>
                  </button>
                ) : (
                  <button
                    id="end-video-call-btn"
                    type="button"
                    onClick={() => void endCall()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <PhoneOff className="h-3.5 w-3.5" />
                    <span>วางสาย</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
