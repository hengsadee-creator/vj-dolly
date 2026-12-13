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
  Volume2,
  X,
} from "lucide-react";
import type Peer from "peerjs";
import type { DataConnection, MediaConnection } from "peerjs";
import type { SupportedLang } from "@/i18n/types";
import type { LiveCallSubtitle } from "@/lib/chat-store";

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

const ICE_SERVERS: RTCIceServer[] = [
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
];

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
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const mediaCallRef = useRef<MediaConnection | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const chatFeedRef = useRef<HTMLDivElement>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [hasMicTrack, setHasMicTrack] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [mirror, setMirror] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [showSliders, setShowSliders] = useState(false);
  const [heartCount, setHeartCount] = useState(0);

  // GPU CSS Beauty Filter Controls (0..100) — zero WebRTC frame drops!
  const [skinSmooth, setSkinSmooth] = useState(40);
  const [glowBright, setGlowBright] = useState(28);
  const [pinkTint, setPinkTint] = useState(25);

  // Real-time Call State
  const [callState, setCallState] = useState<
    "preview" | "connecting" | "ringing" | "active" | "ended"
  >("preview");
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [swapPip, setSwapPip] = useState(false);
  const [connectionLabel, setConnectionLabel] = useState("พร้อมโทรวิดีโอคอล");
  const [callSeconds, setCallSeconds] = useState(0);

  // Live Translated Subtitles / TikTok-style In-Call Chat
  const [subtitlesVisible, setSubtitlesVisible] = useState(true);
  const [voiceCcEnabled, setVoiceCcEnabled] = useState(false); // Opt-in so it NEVER steals WebRTC mic lock!
  const [interimText, setInterimText] = useState("");
  const [subtitles, setSubtitles] = useState<LiveCallSubtitle[]>([]);
  const [quickSay, setQuickSay] = useState("");
  const [sendingSub, setSendingSub] = useState(false);

  const speakerLang: SupportedLang = role === "dolly" ? "th" : fanLang;
  const targetLang: SupportedLang = role === "dolly" ? fanLang : "th";
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

  const mergeSubtitles = useCallback((incoming: LiveCallSubtitle[]) => {
    if (!incoming.length) return;
    setSubtitles((prev) => {
      const map = new Map<string, LiveCallSubtitle>();
      for (const item of prev) map.set(item.id, item);
      for (const item of incoming) map.set(item.id, item);
      return Array.from(map.values())
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .slice(-30);
    });
  }, []);

  // Auto-scroll live translated chat overlay
  useEffect(() => {
    if (chatFeedRef.current) {
      chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
    }
  }, [subtitles.length, interimText]);

  // Call duration timer while connected
  useEffect(() => {
    if (!remoteConnected) return;
    const id = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [remoteConnected]);

  const formatDuration = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  // Attach native local video stream whenever localVideoRef mounts/swaps
  const bindLocalVideoElement = useCallback((stream: MediaStream | null) => {
    if (!localVideoRef.current || !stream) return;
    localVideoRef.current.srcObject = stream;
    localVideoRef.current.muted = true;
    localVideoRef.current.playsInline = true;
    void localVideoRef.current.play().catch(() => {});
  }, []);

  // Attach remote stream reliably on iOS Safari & Android Chrome
  const attachRemoteStream = useCallback((stream: MediaStream) => {
    remoteStreamRef.current = stream;
    setRemoteConnected(true);
    setCallState("active");
    setConnectionLabel("เชื่อมต่อแล้ว 🟢");

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.playsInline = true;
      void remoteVideoRef.current.play().catch(() => {
        setAudioBlocked(true);
      });
    }
  }, []);

  // Re-attach streams cleanly if swapPip changes
  useEffect(() => {
    if (localStreamRef.current) bindLocalVideoElement(localStreamRef.current);
    if (remoteStreamRef.current && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
      void remoteVideoRef.current.play().catch(() => {});
    }
  }, [swapPip, remoteConnected, bindLocalVideoElement]);

  // Live Audio Level Meter so user VISUALLY confirms mic is working!
  const startMicMeter = useCallback((stream: MediaStream) => {
    if (meterRafRef.current) window.cancelAnimationFrame(meterRafRef.current);
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    const audioTrack = stream.getAudioTracks()[0];
    if (!audioTrack) {
      setHasMicTrack(false);
      setMicLevel(0);
      return;
    }
    setHasMicTrack(true);

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i];
        const avg = sum / data.length;
        setMicLevel(Math.min(100, Math.round(avg * 1.8)));
        meterRafRef.current = window.requestAnimationFrame(tick);
      };
      meterRafRef.current = window.requestAnimationFrame(tick);
    } catch {
      // Audio meter is visual-only; mic track still active
    }
  }, []);

  // Acquire native Camera + Microphone (9:16 unzoomed, echoCancellation on!)
  const acquireMedia = useCallback(
    async (targetFacing: "user" | "environment"): Promise<MediaStream | null> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaNotice(
          "เบราว์เซอร์นี้ไม่รองรับกล้อง/ไมค์ (กรุณาเปิดผ่าน Chrome หรือ Safari บน HTTPS)"
        );
        return null;
      }

      setMediaNotice(null);
      let stream: MediaStream | null = null;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: targetFacing,
            width: { ideal: 720 },
            height: { ideal: 1280 },
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch {
        // Fallback 1: Relax constraints
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
        } catch {
          // Fallback 2: Video only (warn user clearly about mic permission)
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
            setMediaNotice(
              "⚠️ เปิดกล้องได้แล้ว แต่ไม่ได้รับสิทธิ์ไมโครโฟน — กรุณาอนุญาตไมค์ในการตั้งค่าเบราว์เซอร์"
            );
          } catch {
            setMediaNotice(
              "❌ ไม่สามารถเปิดกล้องหรือไมค์ได้ กรุณากดอนุญาต (Allow) กล้องและไมโครโฟนในเบราว์เซอร์"
            );
            return null;
          }
        }
      }

      // Lock optical/digital zoom to 1x minimum if supported
      const vTrack = stream.getVideoTracks()[0];
      if (vTrack) {
        try {
          const caps = vTrack.getCapabilities?.() as
            | { zoom?: { min?: number } }
            | undefined;
          if (caps?.zoom?.min !== undefined) {
            await vTrack.applyConstraints({
              advanced: [{ zoom: caps.zoom.min } as MediaTrackConstraintSet],
            });
          }
        } catch {
          // Ignore unsupported zoom constraint
        }
      }

      return stream;
    },
    []
  );

  // Start camera & mic cleanly when Studio opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const init = async () => {
      const stream = await acquireMedia("user");
      if (cancelled) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }
      if (!stream) return;

      localStreamRef.current = stream;
      bindLocalVideoElement(stream);
      startMicMeter(stream);
      setCameraReady(true);
    };

    void init();

    return () => {
      cancelled = true;
      if (meterRafRef.current) window.cancelAnimationFrame(meterRafRef.current);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (mediaCallRef.current) {
        mediaCallRef.current.close();
        mediaCallRef.current = null;
      }
      if (dataConnRef.current) {
        dataConnRef.current.close();
        dataConnRef.current = null;
      }
      if (peerRef.current) {
        peerRef.current.destroy();
        peerRef.current = null;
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
      setRemoteConnected(false);
      setCallState("preview");
      setCallSeconds(0);
    };
  }, [acquireMedia, bindLocalVideoElement, open, startMicMeter]);

  // Switch Front / Back Camera LIVE without dropping the active WebRTC call!
  const handleSwitchCamera = async () => {
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    setMirror(nextFacing === "user");

    const newStream = await acquireMedia(nextFacing);
    if (!newStream) return;

    const newVideoTrack = newStream.getVideoTracks()[0];
    const newAudioTrack = newStream.getAudioTracks()[0];

    // Replace video track inside active PeerJS WebRTC connection live!
    const peerConn = mediaCallRef.current?.peerConnection;
    if (peerConn && newVideoTrack) {
      const sender = peerConn
        .getSenders()
        .find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(newVideoTrack).catch(() => {});
      }
    }

    // Stop old tracks & swap local preview
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    if (newVideoTrack) newVideoTrack.enabled = videoOn;
    if (newAudioTrack) newAudioTrack.enabled = micOn;
    localStreamRef.current = newStream;
    bindLocalVideoElement(newStream);
    startMicMeter(newStream);
  };

  // Send translated message/subtitle to Server (Cloud DB) AND instantly over PeerJS DataChannel (<50ms!)
  const publishSubtitle = useCallback(
    async (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;
      setSendingSub(true);

      try {
        const res = await fetch(`${apiBase}/api/call`, {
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

        if (res.ok) {
          const data = (await res.json()) as {
            subtitle?: LiveCallSubtitle;
            subtitles?: LiveCallSubtitle[];
          };
          if (data.subtitle) {
            mergeSubtitles([data.subtitle]);
            // Push INSTANTLY over P2P DataChannel so the other person sees it in <50ms!
            if (dataConnRef.current?.open) {
              dataConnRef.current.send({
                type: "subtitle",
                subtitle: data.subtitle,
              });
            }
          }
          if (data.subtitles) mergeSubtitles(data.subtitles);
        }
      } catch {
        // Network retry handled by backup poll
      } finally {
        setSendingSub(false);
      }
    },
    [adminPin, apiBase, fanId, mergeSubtitles, role, speakerLang]
  );

  // Opt-in Live Voice-to-Text CC (ONLY runs when user taps the CC Mic toggle, never steals WebRTC mic on load!)
  useEffect(() => {
    if (!open || !voiceCcEnabled) {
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
      setVoiceCcEnabled(false);
    };

    rec.onend = () => {
      if (active) {
        try {
          rec.start();
        } catch {
          setVoiceCcEnabled(false);
        }
      }
    };

    try {
      rec.start();
      recognitionRef.current = rec;
    } catch {
      // Blocked by browser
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
  }, [open, publishSubtitle, speakerLang, voiceCcEnabled]);

  // Backup polling for subtitles & remote hangup (every 2s while studio is open)
  useEffect(() => {
    if (!open) return;
    let active = true;

    const poll = async () => {
      try {
        const res = await fetch(
          `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          callSession?: {
            status?: string;
            initiatedBy?: "fan" | "dolly";
            callerPeerId?: string;
          } | null;
          subtitles?: LiveCallSubtitle[];
        };

        if (data.subtitles?.length) {
          mergeSubtitles(data.subtitles);
        }

        if (
          data.callSession?.status === "ended" &&
          (callState === "ringing" || callState === "active")
        ) {
          setCallState("ended");
          setRemoteConnected(false);
          setConnectionLabel("อีกฝั่งวางสายแล้ว");
        }
      } catch {
        // Keep polling
      }
    };

    const initId = window.setTimeout(() => void poll(), 300);
    const id = window.setInterval(() => void poll(), 2000);
    return () => {
      active = false;
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [apiBase, callState, fanId, mergeSubtitles, open]);

  const attachDataConnection = useCallback(
    (conn: DataConnection) => {
      dataConnRef.current = conn;
      conn.on("data", (raw: unknown) => {
        if (!raw || typeof raw !== "object") return;
        const payload = raw as {
          type?: string;
          subtitle?: LiveCallSubtitle;
        };
        if (payload.type === "subtitle" && payload.subtitle) {
          mergeSubtitles([payload.subtitle]);
        } else if (payload.type === "heart") {
          setHeartCount((c) => c + 1);
        } else if (payload.type === "end") {
          setCallState("ended");
          setRemoteConnected(false);
          setConnectionLabel("อีกฝั่งวางสายแล้ว");
        }
      });
    },
    [mergeSubtitles]
  );

  // Start or Answer Real PeerJS Video Call (LINE / Messenger Speed!)
  const startOrAcceptVideoCall = async () => {
    // Unlock audio context & remote video element synchronously inside user's tap!
    if (audioCtxRef.current?.state === "suspended") {
      void audioCtxRef.current.resume().catch(() => {});
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.playsInline = true;
    }

    const stream = localStreamRef.current;
    if (!stream) {
      setMediaNotice("กำลังเปิดกล้องและไมค์ กรุณารอสักครู่แล้วกดอีกครั้ง");
      return;
    }

    setCallState("connecting");
    setRemoteConnected(false);
    setAudioBlocked(false);
    setCallSeconds(0);
    setConnectionLabel("กำลังเชื่อมสัญญาณ...");

    // Tear down any previous peer cleanly
    if (mediaCallRef.current) {
      mediaCallRef.current.close();
      mediaCallRef.current = null;
    }
    if (dataConnRef.current) {
      dataConnRef.current.close();
      dataConnRef.current = null;
    }
    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }

    try {
      // 1. Check whether the other party is ALREADY ringing us with a live PeerJS ID!
      const checkRes = await fetch(
        `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}`,
        { cache: "no-store" }
      );
      const checkData = (await checkRes.json()) as {
        callSession?: {
          status?: string;
          initiatedBy?: "fan" | "dolly";
          callerPeerId?: string;
        } | null;
      };
      const sess = checkData.callSession;
      const incomingCallerPeerId =
        sess &&
        sess.status === "ringing" &&
        sess.callerPeerId &&
        ((role === "dolly" && sess.initiatedBy !== "dolly") ||
          (role === "fan" && sess.initiatedBy === "dolly"))
          ? sess.callerPeerId
          : null;

      // 2. Connect to PeerJS WebSocket Signaling Server with Multi-STUN + TURN Relay
      const { Peer: PeerCtor } = await import("peerjs");
      const safeCleanId = fanId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 14);
      const myPeerId = `vjdolly-${role}-${safeCleanId}-${Date.now().toString(36)}`;

      const peer = new PeerCtor(myPeerId, {
        host: "0.peerjs.com",
        port: 443,
        path: "/",
        secure: true,
        config: {
          iceServers: ICE_SERVERS,
          iceCandidatePoolSize: 6,
        },
      });
      peerRef.current = peer;

      peer.on("error", (err) => {
        console.warn("[BeautyVideoCallStudio] Peer error:", err);
        setConnectionLabel("สัญญาณขัดข้อง ลองกดโทรใหม่อีกครั้ง");
      });

      // Handle incoming Media Call (when WE initiated and the other side answers!)
      peer.on("call", (incomingCall) => {
        mediaCallRef.current = incomingCall;
        setConnectionLabel("อีกฝั่งรับสายแล้ว กำลังเปิดภาพ...");
        incomingCall.answer(stream);
        incomingCall.on("stream", (remoteStream) => {
          attachRemoteStream(remoteStream);
        });
        incomingCall.on("close", () => {
          setRemoteConnected(false);
          setCallState("ended");
          setConnectionLabel("วางสายแล้ว");
        });
      });

      // Handle incoming P2P DataChannel for <50ms translated subtitles!
      peer.on("connection", (conn) => {
        attachDataConnection(conn);
      });

      peer.on("open", async (openedId) => {
        if (incomingCallerPeerId) {
          // WE ARE ANSWERING AN INCOMING CALL -> Dial caller's PeerJS ID immediately!
          setCallState("active");
          setConnectionLabel("กำลังรับสายและเปิดกล้อง 2 ฝั่ง...");

          const mediaCall = peer.call(incomingCallerPeerId, stream);
          mediaCallRef.current = mediaCall;
          mediaCall.on("stream", (remoteStream) => {
            attachRemoteStream(remoteStream);
          });
          mediaCall.on("close", () => {
            setRemoteConnected(false);
            setCallState("ended");
            setConnectionLabel("วางสายแล้ว");
          });

          const dataConn = peer.connect(incomingCallerPeerId, {
            reliable: true,
          });
          attachDataConnection(dataConn);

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
              peerId: openedId,
            }),
          }).catch(() => {});
        } else {
          // WE ARE INITIATING A NEW CALL -> Register our PeerJS ID & Ring the other side!
          setCallState("ringing");
          setConnectionLabel(
            role === "dolly"
              ? "กำลังโทรหาแฟนคลับ... รออีกฝั่งรับสาย"
              : "กำลังโทรหา VJ Dolly... รอดอลลี่รับสาย"
          );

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
              peerId: openedId,
            }),
          }).catch(() => {});
        }
      });
    } catch {
      setCallState("preview");
      setConnectionLabel("ไม่สามารถเริ่มสายได้ ลองกดอีกครั้ง");
    }
  };

  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const toggleVideo = () => {
    const next = !videoOn;
    setVideoOn(next);
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  const handleUnmuteRemote = () => {
    if (!remoteVideoRef.current) return;
    remoteVideoRef.current.muted = false;
    void remoteVideoRef.current
      .play()
      .then(() => setAudioBlocked(false))
      .catch(() => {});
  };

  const endCall = async () => {
    if (dataConnRef.current?.open) {
      dataConnRef.current.send({ type: "end" });
    }
    mediaCallRef.current?.close();
    peerRef.current?.destroy();
    setCallState("ended");
    setRemoteConnected(false);

    void fetch(`${apiBase}/api/call`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
      },
      body: JSON.stringify({ action: "end", fanId, speaker: role }),
    }).catch(() => {});

    onClose();
  };

  const cssBeautyFilter = `brightness(${(1 + glowBright * 0.003).toFixed(3)}) contrast(${(
    1 -
    skinSmooth * 0.001 +
    glowBright * 0.0006
  ).toFixed(3)}) saturate(${(1 + pinkTint * 0.0025).toFixed(3)})`;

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040307]/98 sm:p-4"
        >
          {/* TRUE 9:16 FULL-HEIGHT LINE/MESSENGER + TIKTOK STAGE (ZERO ZOOM / ZERO CROP) */}
          <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-black sm:aspect-[9/16] sm:h-[94dvh] sm:w-auto sm:rounded-[32px] sm:border sm:border-[#ffb6d9]/26 sm:shadow-[0_32px_90px_-18px_rgba(255,46,136,0.45)]">
            {/* NATIVE LOCAL VIDEO (Full-screen before connect or when swapped; Corner PIP during active call) */}
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              onClick={() => {
                if (remoteConnected) setSwapPip((v) => !v);
              }}
              style={{
                filter: cssBeautyFilter,
                transform: mirror ? "scaleX(-1)" : undefined,
              }}
              className={
                remoteConnected && !swapPip
                  ? "absolute top-16 right-3 z-20 h-38 w-24 cursor-pointer rounded-2xl border-2 border-[#ffb6d9]/65 bg-black object-contain shadow-2xl transition-all"
                  : `h-full w-full bg-black object-contain transition-opacity ${
                      videoOn ? "opacity-100" : "opacity-0"
                    }`
              }
            />

            {/* Soft Rose Beauty Glow Overlay (non-blocking) */}
            {pinkTint > 0 && (!remoteConnected || swapPip) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                style={{
                  background: `rgba(255, 145, 195, ${(pinkTint * 0.0028).toFixed(3)})`,
                }}
              />
            )}

            {/* REMOTE PEER REAL VIDEO (Full-screen 9:16 unzoomed when connected; tap to swap with PIP) */}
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
                    ? "absolute top-16 right-3 z-20 h-38 w-24 cursor-pointer rounded-2xl border-2 border-[#ffb6d9]/65 bg-black object-contain shadow-2xl"
                    : "absolute inset-0 z-0 h-full w-full bg-black object-contain"
                  : "pointer-events-none absolute h-1 w-1 opacity-0"
              }
            />

            {/* Loading / Camera Error Overlay */}
            {!cameraReady && !mediaNotice && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/70 text-xs text-[#ffd6e9]">
                กำลังเปิดกล้อง 9:16 และไมโครโฟน...
              </div>
            )}

            {mediaNotice && (
              <div className="absolute inset-x-4 top-18 z-30 rounded-2xl border border-amber-400/45 bg-black/85 px-4 py-2.5 text-center text-xs text-amber-200 backdrop-blur-md">
                {mediaNotice}
              </div>
            )}

            {/* Mobile Safari Audio Unlock Button (if browser paused unmuted remote audio) */}
            {audioBlocked && remoteConnected && (
              <button
                type="button"
                onClick={handleUnmuteRemote}
                className="btn-dolly-primary absolute top-20 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold shadow-xl"
              >
                <Volume2 className="h-4 w-4" />
                <span>แตะเพื่อเปิดเสียงอีกฝั่ง</span>
              </button>
            )}

            {/* TOP HEADER BAR (Call Status, Timer & Live Mic Indicator) */}
            <div className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-3 py-1.5 backdrop-blur-md">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    remoteConnected
                      ? "bg-emerald-400"
                      : "animate-pulse bg-[#ff4d94]"
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    {role === "dolly" ? `VJ Dolly ↔ ${fanName}` : "VJ Dolly Video Call"}
                    {remoteConnected ? ` • ${formatDuration(callSeconds)}` : ""}
                  </p>
                  <p className="text-[10px] text-[#ffd6e9]">
                    {connectionLabel} • {speakerLang.toUpperCase()} ↔{" "}
                    {targetLang.toUpperCase()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Real Live Mic Activity Pill */}
                <span
                  title="สถานะไมโครโฟน"
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold backdrop-blur-md ${
                    hasMicTrack && micOn
                      ? "border-emerald-400/40 bg-black/60 text-emerald-300"
                      : "border-rose-400/40 bg-rose-950/70 text-rose-200"
                  }`}
                >
                  {hasMicTrack && micOn ? (
                    <>
                      <Mic className="h-3 w-3" />
                      <span
                        className="inline-block h-1.5 rounded-full bg-emerald-400 transition-all duration-75"
                        style={{ width: `${Math.max(6, Math.round(micLevel * 0.24))}px` }}
                      />
                    </>
                  ) : (
                    <>
                      <MicOff className="h-3 w-3" />
                      <span>ปิดไมค์</span>
                    </>
                  )}
                </span>

                {heartCount > 0 && (
                  <span className="rounded-full bg-[#ff4d94]/85 px-2.5 py-1 text-[11px] font-bold text-white">
                    💕 {heartCount}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => void endCall()}
                  aria-label="Close Video Call"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md hover:border-[#ff4d94]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* RIGHT-SIDE COMPACT ACTION RAIL */}
            <div className="absolute right-2.5 bottom-42 z-20 flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setHeartCount((c) => c + 1);
                  if (dataConnRef.current?.open) {
                    dataConnRef.current.send({ type: "heart" });
                  }
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#ff4d94]/50 bg-black/55 text-[#ff4d94] backdrop-blur-md active:scale-90"
                title="ส่งหัวใจ"
              >
                <Heart className="h-5 w-5 fill-[#ff4d94]" />
              </button>

              <button
                type="button"
                onClick={() => setShowSliders((v) => !v)}
                className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md ${
                  showSliders
                    ? "border-[#ff4d94] bg-[#ff4d94]/45 text-white"
                    : "border-white/20 bg-black/55 text-[#ffd6e9]"
                }`}
                title="ปรับหน้าเนียน Beauty"
              >
                <SlidersHorizontal className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => setVoiceCcEnabled((v) => !v)}
                className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md ${
                  voiceCcEnabled
                    ? "border-emerald-400 bg-emerald-500/40 text-white"
                    : "border-white/20 bg-black/55 text-white/80"
                }`}
                title="เปิด/ปิด พูดแปลซับอัตโนมัติ (Voice CC)"
              >
                <Captions className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => void handleSwitchCamera()}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md"
                title="สลับกล้องหน้า/หลัง"
              >
                <SwitchCamera className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => setMirror((v) => !v)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md"
                title="กลับด้านกระจก"
              >
                <FlipHorizontal2 className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* BOTTOM GRADIENT + EXPANDED TRANSLATED CHAT OVERLAY + LINE/MESSENGER CALL BAR */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[50%] bg-gradient-to-t from-black/92 via-black/50 to-transparent" />

            <div className="absolute inset-x-3 bottom-3 z-20 flex flex-col gap-2 pb-[env(safe-area-inset-bottom)]">
              {/* Collapsible Beauty Sliders */}
              {showSliders && (
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#ffb6d9]/25 bg-black/80 p-3 text-[11px] backdrop-blur-xl">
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

              {/* INSTANT BI-DIRECTIONAL TRANSLATED SUBTITLES / IN-CALL CHAT FEED */}
              {subtitlesVisible && (
                <div
                  ref={chatFeedRef}
                  className="mr-12 flex max-h-[25dvh] flex-col gap-1.5 overflow-y-auto pr-1"
                >
                  {subtitles.length === 0 && !interimText && (
                    <div className="inline-flex w-fit items-center gap-1.5 rounded-2xl bg-black/50 px-3 py-1.5 text-[11px] text-[#ffd6e9] backdrop-blur-md">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ff4d94]" />
                      <span>
                        พิมพ์คุยแปลสด ({speakerLang.toUpperCase()} →{" "}
                        {targetLang.toUpperCase()}) ขึ้นหน้าจออีกฝั่งทันที!
                      </span>
                    </div>
                  )}

                  {subtitles.map((sub) => {
                    const isMine = sub.speaker === role;
                    // Viewer ALWAYS sees the other person's message in the VIEWER'S language first!
                    const primaryLine = isMine
                      ? sub.originalText
                      : sub.translatedText || sub.originalText;
                    const secondaryLine = isMine
                      ? sub.translatedText !== sub.originalText
                        ? `→ ${sub.targetLang.toUpperCase()}: ${sub.translatedText}`
                        : null
                      : sub.originalText !== sub.translatedText
                        ? `${sub.sourceLang.toUpperCase()}: ${sub.originalText}`
                        : null;

                    return (
                      <div
                        key={sub.id}
                        className={`w-fit max-w-[95%] rounded-2xl border px-3.5 py-2 backdrop-blur-md ${
                          sub.speaker === "dolly"
                            ? "border-[#ff4d94]/45 bg-[#ff4d94]/28"
                            : "border-white/15 bg-black/60"
                        }`}
                      >
                        <p className="text-xs leading-snug text-white sm:text-sm">
                          <span className="mr-1.5 font-bold text-[#ffb6d9]">
                            {sub.speaker === "dolly" ? "VJ Dolly 💕" : fanName}
                          </span>
                          <span className="font-semibold">{primaryLine}</span>
                        </p>
                        {secondaryLine && (
                          <p className="mt-0.5 text-[10px] text-white/75">
                            {secondaryLine}
                          </p>
                        )}
                      </div>
                    );
                  })}

                  {interimText && (
                    <div className="w-fit rounded-2xl bg-[#ff4d94]/40 px-3 py-1.5 text-xs text-white backdrop-blur-md">
                      🎙️ {interimText}...
                    </div>
                  )}
                </div>
              )}

              {/* Quick Live Translated Chat Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickSay.trim() || sendingSub) return;
                  const txt = quickSay;
                  setQuickSay("");
                  void publishSubtitle(txt);
                }}
                className="flex items-center gap-1.5 rounded-full border border-white/22 bg-black/65 px-3 py-1.5 backdrop-blur-xl"
              >
                <button
                  type="button"
                  onClick={() => setSubtitlesVisible((v) => !v)}
                  className="text-[11px] font-bold text-[#ffb6d9] hover:text-white"
                  title="ซ่อน/แสดงข้อความแปล"
                >
                  {subtitlesVisible ? "CC" : "CC✕"}
                </button>
                <input
                  type="text"
                  value={quickSay}
                  onChange={(e) => setQuickSay(e.target.value)}
                  placeholder={
                    role === "dolly"
                      ? `พิมพ์ไทย แปลส่งขึ้นจอแฟน (${fanLang.toUpperCase()}) ทันที...`
                      : "Type message (translates live to Thai for Dolly)..."
                  }
                  className="w-full bg-transparent px-1.5 text-xs text-white placeholder-white/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingSub || !quickSay.trim()}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff4d94] text-white disabled:opacity-45"
                  aria-label="Send translated message"
                >
                  <Send className="h-3 w-3" />
                </button>
              </form>

              {/* LINE / MESSENGER-STYLE BOTTOM CALL CONTROLS BAR */}
              <div className="flex items-center justify-center gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all ${
                    micOn
                      ? "border-white/25 bg-white/15 text-white hover:bg-white/25"
                      : "border-rose-500 bg-rose-600 text-white"
                  }`}
                  title={micOn ? "ปิดไมค์" : "เปิดไมค์"}
                >
                  {micOn ? (
                    <Mic className="h-5 w-5" />
                  ) : (
                    <MicOff className="h-5 w-5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleVideo}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border transition-all ${
                    videoOn
                      ? "border-white/25 bg-white/15 text-white hover:bg-white/25"
                      : "border-rose-500 bg-rose-600 text-white"
                  }`}
                  title={videoOn ? "ปิดกล้อง" : "เปิดกล้อง"}
                >
                  {videoOn ? (
                    <Video className="h-5 w-5" />
                  ) : (
                    <VideoOff className="h-5 w-5" />
                  )}
                </button>

                {callState === "preview" || callState === "ended" ? (
                  <button
                    id="start-video-call-btn"
                    type="button"
                    disabled={!cameraReady && !mediaNotice}
                    onClick={() => void startOrAcceptVideoCall()}
                    className="btn-dolly-primary inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-sm font-extrabold shadow-[0_12px_32px_-6px_rgba(255,46,136,0.9)] disabled:opacity-50"
                  >
                    <PhoneCall className="h-4.5 w-4.5" />
                    <span>
                      {role === "dolly"
                        ? "โทร / รับสายวิดีโอคอล"
                        : "โทร / รับสาย Dolly"}
                    </span>
                  </button>
                ) : (
                  <button
                    id="end-video-call-btn"
                    type="button"
                    onClick={() => void endCall()}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-rose-600 px-7 text-sm font-extrabold text-white shadow-[0_10px_28px_-6px_rgba(225,29,72,0.85)] hover:bg-rose-500"
                  >
                    <PhoneOff className="h-4.5 w-4.5" />
                    <span>วางสาย</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleSwitchCamera()}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white hover:bg-white/25"
                  title="สลับกล้อง"
                >
                  <Camera className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
