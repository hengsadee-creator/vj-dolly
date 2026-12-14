"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Send,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import type Peer from "peerjs";
import type { DataConnection, MediaConnection } from "peerjs";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import type { SupportedLang } from "@/i18n/types";
import type { LiveCallSubtitle } from "@/lib/chat-store";
import {
  MediaPermissionGuideCard,
  type MediaCheckIssue,
} from "./MediaPermissionGuideCard";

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
  "zh-CN": "zh-CN",
  "zh-TW": "zh-TW",
  ja: "ja-JP",
  ko: "ko-KR",
  ar: "ar-SA",
  de: "de-DE",
  fr: "fr-FR",
  es: "es-ES",
  it: "it-IT",
  ru: "ru-RU",
  id: "id-ID",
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
  autoConnect?: boolean;
  onClose: () => void;
}

export function BeautyVideoCallStudio({
  open,
  role,
  fanId,
  fanName,
  fanLang,
  adminPin,
  autoConnect = true,
  onClose,
}: BeautyVideoCallStudioProps) {
  const uiLang: SupportedLang = role === "dolly" ? "th" : fanLang;
  const ui = getPortalUiCopy(uiLang);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const mediaCallRef = useRef<MediaConnection | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeCallRoomIdRef = useRef<string | null>(null);
  const silenceFallbackTimerRef = useRef<number | null>(null);
  const pendingInterimRef = useRef<string>("");
  const lastDispatchedTextRef = useRef<{ text: string; at: number }>({
    text: "",
    at: 0,
  });
  const hasAutoConnectedRef = useRef(false);
  const captionBoxRef = useRef<HTMLDivElement>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [mediaIssue, setMediaIssue] = useState<MediaCheckIssue>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);

  const [callState, setCallState] = useState<
    "connecting" | "ringing" | "active" | "ended"
  >("connecting");
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [swapPip, setSwapPip] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  // Strictly Ephemeral In-Memory Subtitles (NEVER saved to localStorage or DB!)
  const [subtitles, setSubtitles] = useState<LiveCallSubtitle[]>([]);
  const [interimText, setInterimText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [fallbackCaption, setFallbackCaption] = useState("");

  const speakerLang: SupportedLang = role === "dolly" ? "th" : fanLang;
  const targetLang: SupportedLang = role === "dolly" ? fanLang : "th";
  const isSameLang = speakerLang === targetLang;
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

  const peerDisplayName = role === "dolly" ? fanName : "VJ Dolly";

  // Strict Zero-Leak Wipe Helper (called on call start, hangup, disconnect, refresh, unmount)
  const wipeCaptions = useCallback(() => {
    if (silenceFallbackTimerRef.current !== null) {
      window.clearTimeout(silenceFallbackTimerRef.current);
      silenceFallbackTimerRef.current = null;
    }
    pendingInterimRef.current = "";
    lastDispatchedTextRef.current = { text: "", at: 0 };
    setSubtitles([]);
    setInterimText("");
  }, []);

  // Room-Isolated Subtitle Merge (drops any subtitle from a different callRoomId!)
  const mergeSubtitles = useCallback((incoming: LiveCallSubtitle[]) => {
    if (!incoming.length) return;
    const currentRoomId = activeCallRoomIdRef.current;
    const scoped = incoming.filter(
      (item) =>
        !currentRoomId ||
        !item.callRoomId ||
        item.callRoomId === currentRoomId
    );
    if (!scoped.length) return;

    setSubtitles((prev) => {
      const map = new Map<string, LiveCallSubtitle>();
      for (const item of prev) map.set(item.id, item);
      for (const item of scoped) map.set(item.id, item);
      return Array.from(map.values())
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .slice(-16);
    });
  }, []);

  // Auto-scroll caption box smoothly when new translated lines arrive
  useEffect(() => {
    if (captionBoxRef.current) {
      captionBoxRef.current.scrollTop = captionBoxRef.current.scrollHeight;
    }
  }, [subtitles.length, interimText]);

  // Wipe ephemeral state on browser refresh/unload
  useEffect(() => {
    if (!open) return;
    const handleUnload = () => {
      wipeCaptions();
      activeCallRoomIdRef.current = null;
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, [open, wipeCaptions]);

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

  // Bind local portrait stream cleanly
  const bindLocalVideoElement = useCallback((stream: MediaStream | null) => {
    if (!localVideoRef.current || !stream) return;
    localVideoRef.current.srcObject = stream;
    localVideoRef.current.muted = true;
    localVideoRef.current.playsInline = true;
    void localVideoRef.current.play().catch(() => {});
  }, []);

  // Bind remote video & audio reliably on iOS Safari & Android Chrome
  const attachRemoteStream = useCallback((stream: MediaStream) => {
    remoteStreamRef.current = stream;
    setRemoteConnected(true);
    setCallState("active");

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.playsInline = true;
      void remoteVideoRef.current.play().catch(() => {
        setAudioBlocked(true);
      });
    }
  }, []);

  // Re-bind video streams if PiP is swapped or remote connects
  useEffect(() => {
    if (localStreamRef.current) bindLocalVideoElement(localStreamRef.current);
    if (remoteStreamRef.current && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.playsInline = true;
      void remoteVideoRef.current.play().catch(() => {
        setAudioBlocked(true);
      });
    }
  }, [swapPip, remoteConnected, bindLocalVideoElement]);

  // Acquire Portrait 9:16 Camera + Microphone in ONE permission prompt
  const acquireMedia = useCallback(
    async (
      targetFacing: "user" | "environment"
    ): Promise<MediaStream | null> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaIssue("unsupported");
        setMediaNotice(ui.callMediaBlockedErr);
        return null;
      }

      setMediaNotice(null);
      setMediaIssue(null);
      let stream: MediaStream | null = null;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacing },
            aspectRatio: { ideal: 9 / 16 },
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
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: targetFacing },
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
        } catch {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: true,
            });
          } catch {
            try {
              stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false,
              });
              setMediaNotice(ui.callMicPermissionWarn);
            } catch {
              setMediaIssue("denied");
              setMediaNotice(ui.callMediaBlockedErr);
              return null;
            }
          }
        }
      }

      // Lock optical/digital zoom to 1x minimum so front camera never zooms in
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
    [ui.callMediaBlockedErr, ui.callMicPermissionWarn]
  );

  // Attach P2P DataChannel for instant <50ms bi-directional room-scoped subtitles & hangup sync
  const attachDataConnection = useCallback(
    (conn: DataConnection) => {
      dataConnRef.current = conn;
      conn.on("data", (raw: unknown) => {
        if (!raw || typeof raw !== "object") return;
        const payload = raw as {
          type?: string;
          callRoomId?: string;
          subtitle?: LiveCallSubtitle;
        };
        if (payload.type === "subtitle" && payload.subtitle) {
          if (
            activeCallRoomIdRef.current &&
            payload.callRoomId &&
            payload.callRoomId !== activeCallRoomIdRef.current
          ) {
            return; // Ignore any mismatched room packet!
          }
          mergeSubtitles([payload.subtitle]);
        } else if (payload.type === "end") {
          wipeCaptions();
          activeCallRoomIdRef.current = null;
          setCallState("ended");
          setRemoteConnected(false);
        }
      });
    },
    [mergeSubtitles, wipeCaptions]
  );

  // Connect PeerJS Video + Audio + DataChannel automatically inside a unique single-use callRoomId (UUID v4)
  const connectLiveCall = useCallback(
    async (stream: MediaStream) => {
      wipeCaptions();
      activeCallRoomIdRef.current = null;
      setCallState("connecting");
      setRemoteConnected(false);
      setAudioBlocked(false);
      setCallSeconds(0);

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
        // 1. Check whether the other party is already ringing with a unique callRoomId & live PeerJS ID
        const checkRes = await fetch(
          `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}`,
          { cache: "no-store" }
        );
        const checkData = (await checkRes.json()) as {
          callSession?: {
            callId?: string;
            callRoomId?: string;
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
        const incomingRoomId = sess?.callRoomId ?? sess?.callId ?? null;

        // 2. Open PeerJS WebSocket Signaling with Multi-STUN + TURN Relay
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
          console.warn("[VideoCall] Peer error:", err);
        });

        // Handle incoming Media Call when the other side answers our ring
        peer.on("call", (incomingCall) => {
          mediaCallRef.current = incomingCall;
          incomingCall.answer(stream);
          incomingCall.on("stream", (remoteStream) => {
            attachRemoteStream(remoteStream);
          });
          incomingCall.on("close", () => {
            wipeCaptions();
            activeCallRoomIdRef.current = null;
            setRemoteConnected(false);
            setCallState("ended");
          });
        });

        // Handle incoming P2P DataChannel for instant room-scoped 2-way subtitles
        peer.on("connection", (conn) => {
          attachDataConnection(conn);
        });

        peer.on("open", async (openedId) => {
          if (incomingCallerPeerId) {
            // ANSWERING an incoming call -> Bind to caller's unique callRoomId!
            if (incomingRoomId) {
              activeCallRoomIdRef.current = incomingRoomId;
            }
            setCallState("active");

            const mediaCall = peer.call(incomingCallerPeerId, stream);
            mediaCallRef.current = mediaCall;
            mediaCall.on("stream", (remoteStream) => {
              attachRemoteStream(remoteStream);
            });
            mediaCall.on("close", () => {
              wipeCaptions();
              activeCallRoomIdRef.current = null;
              setRemoteConnected(false);
              setCallState("ended");
            });

            const dataConn = peer.connect(incomingCallerPeerId, {
              reliable: true,
            });
            attachDataConnection(dataConn);

            const acceptRes = await fetch(`${apiBase}/api/call`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
              },
              body: JSON.stringify({
                action: "accept",
                fanId,
                fanName,
                fanLang,
                speaker: role,
                peerId: openedId,
              }),
            }).catch(() => null);
            if (acceptRes?.ok) {
              const d = (await acceptRes.json()) as { callRoomId?: string };
              if (d.callRoomId) activeCallRoomIdRef.current = d.callRoomId;
            }
          } else {
            // INITIATING a new call -> Server mints a fresh single-use UUID v4 callRoomId!
            setCallState("ringing");

            const reqRes = await fetch(`${apiBase}/api/call`, {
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
            }).catch(() => null);
            if (reqRes?.ok) {
              const d = (await reqRes.json()) as { callRoomId?: string };
              if (d.callRoomId) activeCallRoomIdRef.current = d.callRoomId;
            }
          }
        });
      } catch {
        setCallState("ringing");
      }
    },
    [
      adminPin,
      apiBase,
      attachDataConnection,
      attachRemoteStream,
      fanId,
      fanLang,
      fanName,
      role,
      wipeCaptions,
    ]
  );

  // Auto-request Camera + Mic & auto-start PeerJS Call immediately on open (wiping history on open & close!)
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    hasAutoConnectedRef.current = false;

    const init = async () => {
      wipeCaptions();
      activeCallRoomIdRef.current = null;
      const stream = await acquireMedia("user");
      if (cancelled) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }
      if (!stream) return;

      localStreamRef.current = stream;
      bindLocalVideoElement(stream);
      setCameraReady(true);

      if (autoConnect && !hasAutoConnectedRef.current) {
        hasAutoConnectedRef.current = true;
        void connectLiveCall(stream);
      }
    };

    void init();

    return () => {
      cancelled = true;
      wipeCaptions();
      activeCallRoomIdRef.current = null;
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
      setCallState("connecting");
      setCallSeconds(0);
    };
  }, [
    acquireMedia,
    autoConnect,
    bindLocalVideoElement,
    connectLiveCall,
    open,
    wipeCaptions,
  ]);

  // Translate & broadcast ephemeral spoken subtitle scoped strictly to activeCallRoomId
  const publishSubtitle = useCallback(
    async (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;

      // Deduplicate identical phrase dispatched by 2.5s silence timer + immediate isFinal
      const nowMs = Date.now();
      if (
        lastDispatchedTextRef.current.text === clean &&
        nowMs - lastDispatchedTextRef.current.at < 3500
      ) {
        return;
      }
      lastDispatchedTextRef.current = { text: clean, at: nowMs };

      if (silenceFallbackTimerRef.current !== null) {
        window.clearTimeout(silenceFallbackTimerRef.current);
        silenceFallbackTimerRef.current = null;
      }
      pendingInterimRef.current = "";
      setInterimText("");
      setIsTranslating(true);

      const roomId = activeCallRoomIdRef.current ?? undefined;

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
            fanLang,
            callRoomId: roomId,
            speaker: role,
            text: clean,
            sourceLang: speakerLang,
            targetLang,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            callRoomId?: string;
            subtitle?: LiveCallSubtitle;
            subtitles?: LiveCallSubtitle[];
          };
          if (data.callRoomId && !activeCallRoomIdRef.current) {
            activeCallRoomIdRef.current = data.callRoomId;
          }
          if (data.subtitle) {
            mergeSubtitles([data.subtitle]);
            if (dataConnRef.current?.open) {
              dataConnRef.current.send({
                type: "subtitle",
                callRoomId: activeCallRoomIdRef.current ?? data.callRoomId,
                subtitle: data.subtitle,
              });
            }
          }
          if (data.subtitles) mergeSubtitles(data.subtitles);
        }
      } catch {
        // Transient network hiccup ignored
      } finally {
        setIsTranslating(false);
      }
    },
    [
      adminPin,
      apiBase,
      fanId,
      fanLang,
      mergeSubtitles,
      role,
      speakerLang,
      targetLang,
    ]
  );

  // Android-Hardened Continuous Speech-to-Text:
  // - Explicit BCP-47 locale binding (all 13 languages)
  // - 200ms auto-restart on BOTH `onend` and `onerror` while call is active & unmuted
  // - Immediate translation on `isFinal` + 2.5s silence fallback timer on `interimResults`!
  const isCallActive = open && cameraReady && micOn && callState !== "ended";

  useEffect(() => {
    if (!isCallActive) {
      if (silenceFallbackTimerRef.current !== null) {
        window.clearTimeout(silenceFallbackTimerRef.current);
        silenceFallbackTimerRef.current = null;
      }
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

    if (!SpeechCtor) {
      const noSupportTimer = window.setTimeout(() => {
        setSpeechSupported(false);
        setIsListening(false);
      }, 0);
      return () => window.clearTimeout(noSupportTimer);
    }

    let active = true;
    let restartTimer: number | null = null;
    const rec = new SpeechCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = SPEECH_LOCALE_MAP[speakerLang] ?? "en-US";

    const scheduleRestart = () => {
      if (!active) return;
      if (restartTimer !== null) window.clearTimeout(restartTimer);
      restartTimer = window.setTimeout(() => {
        if (!active) return;
        try {
          rec.lang = SPEECH_LOCALE_MAP[speakerLang] ?? "en-US";
          rec.start();
        } catch {
          // Ignore if already started; next cycle recovers
        }
      }, 200);
    };

    rec.onstart = () => {
      if (active) setIsListening(true);
    };

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0]?.transcript ?? "";
        if (event.results[i].isFinal) {
          if (silenceFallbackTimerRef.current !== null) {
            window.clearTimeout(silenceFallbackTimerRef.current);
            silenceFallbackTimerRef.current = null;
          }
          pendingInterimRef.current = "";
          setInterimText("");
          void publishSubtitle(chunk);
        } else {
          interim += chunk;
        }
      }

      const trimmedInterim = interim.trim();
      setInterimText(trimmedInterim);

      // 2.5-second silence fallback timer so Android Chrome ALWAYS delivers Thai subtitles
      // even when the Android Speech engine drops `isFinal`!
      if (trimmedInterim) {
        pendingInterimRef.current = trimmedInterim;
        if (silenceFallbackTimerRef.current !== null) {
          window.clearTimeout(silenceFallbackTimerRef.current);
        }
        silenceFallbackTimerRef.current = window.setTimeout(() => {
          const phraseToFlush = pendingInterimRef.current.trim();
          if (phraseToFlush && active) {
            pendingInterimRef.current = "";
            setInterimText("");
            void publishSubtitle(phraseToFlush);
          }
        }, 2500);
      }
    };

    rec.onerror = (ev) => {
      setIsListening(false);
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setSpeechSupported(false);
        active = false;
        return;
      }
      // Recover seamlessly from Android Chrome `no-speech`, `aborted`, or `network` dropouts after 200ms
      scheduleRestart();
    };

    rec.onend = () => {
      setIsListening(false);
      // Flush any trailing interim phrase if Android ended recognition abruptly
      const trailing = pendingInterimRef.current.trim();
      if (trailing && active) {
        pendingInterimRef.current = "";
        setInterimText("");
        void publishSubtitle(trailing);
      }
      scheduleRestart();
    };

    const bootTimer = window.setTimeout(() => {
      if (!active) return;
      try {
        rec.start();
        recognitionRef.current = rec;
      } catch {
        scheduleRestart();
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(bootTimer);
      if (restartTimer !== null) window.clearTimeout(restartTimer);
      if (silenceFallbackTimerRef.current !== null) {
        window.clearTimeout(silenceFallbackTimerRef.current);
        silenceFallbackTimerRef.current = null;
      }
      try {
        rec.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
      setIsListening(false);
    };
  }, [isCallActive, publishSubtitle, speakerLang]);

  // Room-Scoped Ephemeral Backup Polling every 1.2s (NEVER leaks past calls!)
  useEffect(() => {
    if (!open) return;
    let active = true;

    const poll = async () => {
      try {
        const roomParam = activeCallRoomIdRef.current
          ? `&callRoomId=${encodeURIComponent(activeCallRoomIdRef.current)}`
          : "";
        const res = await fetch(
          `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}${roomParam}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          callSession?: { status?: string; callRoomId?: string } | null;
          subtitles?: LiveCallSubtitle[];
        };

        if (data.subtitles?.length) {
          mergeSubtitles(data.subtitles);
        }

        if (
          data.callSession?.status === "ended" &&
          (callState === "ringing" || callState === "active")
        ) {
          wipeCaptions();
          activeCallRoomIdRef.current = null;
          setCallState("ended");
          setRemoteConnected(false);
        }
      } catch {
        // Retry on next tick
      }
    };

    const initId = window.setTimeout(() => void poll(), 350);
    const id = window.setInterval(() => void poll(), 1200);
    return () => {
      active = false;
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [apiBase, callState, fanId, mergeSubtitles, open, wipeCaptions]);

  // 1. Toggle Mic (Mute / Unmute)
  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  // 2. Switch Camera (Front / Back) live without dropping WebRTC stream
  const handleSwitchCamera = async () => {
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);

    const newStream = await acquireMedia(nextFacing);
    if (!newStream) return;

    const newVideoTrack = newStream.getVideoTracks()[0];
    const newAudioTrack = newStream.getAudioTracks()[0];

    const peerConn = mediaCallRef.current?.peerConnection;
    if (peerConn && newVideoTrack) {
      const sender = peerConn
        .getSenders()
        .find((s) => s.track?.kind === "video");
      if (sender) {
        await sender.replaceTrack(newVideoTrack).catch(() => {});
      }
    }

    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    if (newVideoTrack) newVideoTrack.enabled = videoOn;
    if (newAudioTrack) newAudioTrack.enabled = micOn;
    localStreamRef.current = newStream;
    bindLocalVideoElement(newStream);
  };

  // 3. Toggle Camera (On / Off)
  const toggleVideo = () => {
    const next = !videoOn;
    setVideoOn(next);
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  // 4. End Call cleanly + IMMEDIATELY wipe ephemeral captions on both sides!
  const handleEndCall = () => {
    const endingRoomId = activeCallRoomIdRef.current ?? undefined;
    if (dataConnRef.current?.open) {
      dataConnRef.current.send({ type: "end", callRoomId: endingRoomId });
    }
    mediaCallRef.current?.close();
    peerRef.current?.destroy();
    wipeCaptions();
    activeCallRoomIdRef.current = null;
    setCallState("ended");
    setRemoteConnected(false);

    void fetch(`${apiBase}/api/call`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(adminPin ? { "x-dolly-admin-pin": adminPin } : {}),
      },
      body: JSON.stringify({
        action: "end",
        fanId,
        callRoomId: endingRoomId,
        speaker: role,
      }),
    }).catch(() => {});

    onClose();
  };

  const handleUnmuteRemote = () => {
    if (!remoteVideoRef.current) return;
    remoteVideoRef.current.muted = false;
    void remoteVideoRef.current
      .play()
      .then(() => setAudioBlocked(false))
      .catch(() => {});
  };

  const handleFallbackSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fallbackCaption.trim()) return;
    const text = fallbackCaption;
    setFallbackCaption("");
    await publishSubtitle(text);
  };

  if (!open) return null;

  const statusText =
    callState === "active" && remoteConnected
      ? `${ui.callConnected} · ${formatDuration(callSeconds)}`
      : callState === "ringing"
        ? role === "dolly"
          ? ui.callRingingFan
          : ui.callRingingDolly
        : callState === "ended"
          ? ui.callEnded
          : cameraReady
            ? ui.callConnecting
            : ui.callCameraOpening;

  const isLocalMain = !remoteConnected || swapPip;
  const visibleCaptions = subtitles.slice(-3);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#060508]">
      {/* Portrait-First 9:16 Native Mobile Video Stage (100dvh, zero overflow) */}
      <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0c0a12] sm:h-[94dvh] sm:w-auto sm:aspect-[9/16] sm:rounded-[34px] sm:border sm:border-[#ffb6d9]/25 sm:shadow-[0_30px_90px_-15px_rgba(255,46,136,0.5)]">
        {/* Remote Video Layer */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          onClick={() => {
            if (remoteConnected && swapPip) setSwapPip(false);
          }}
          className={
            !remoteConnected
              ? "hidden"
              : swapPip
                ? "absolute top-16 right-4 z-30 h-36 w-[84px] cursor-pointer rounded-2xl border-2 border-white/30 bg-black object-cover shadow-2xl"
                : "absolute inset-0 z-10 h-full w-full object-cover"
          }
        />

        {/* Local Camera Layer (Portrait 9:16 object-cover, natural warm glow) */}
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          onClick={() => {
            if (remoteConnected && !swapPip) setSwapPip(true);
          }}
          style={{
            filter: "brightness(1.05) saturate(1.06)",
            transform: facingMode === "user" ? "scaleX(-1)" : undefined,
          }}
          className={
            isLocalMain
              ? "absolute inset-0 z-10 h-full w-full object-cover"
              : "absolute top-16 right-4 z-30 h-36 w-[84px] cursor-pointer rounded-2xl border-2 border-white/30 bg-black object-cover shadow-2xl"
          }
        />

        {/* Soft Top & Bottom Gradient Scrims for Legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-28 bg-gradient-to-b from-black/75 via-black/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-80 bg-gradient-to-t from-black/92 via-black/60 to-transparent"
        />

        {/* Clean Top Call Header (Peer Name + Live Status) */}
        <div className="absolute inset-x-4 top-4 z-30 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-black/50 px-3.5 py-2 backdrop-blur-md">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                remoteConnected
                  ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                  : "animate-pulse bg-[#ff4d94]"
              }`}
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white sm:text-sm">
                {peerDisplayName}
              </p>
              <p className="text-[10px] font-medium text-white/75">
                {statusText}
              </p>
            </div>
          </div>

          {/* Language Translation Pair Pill */}
          <div className="rounded-full border border-[#ffb6d9]/30 bg-black/55 px-3 py-1.5 text-[11px] font-bold text-[#ffd6e9] backdrop-blur-md">
            {isSameLang
              ? `${speakerLang.toUpperCase()} CC`
              : `${speakerLang.toUpperCase()} ↔ ${targetLang.toUpperCase()}`}
          </div>
        </div>

        {/* Illustrated Camera / Mic Permission Recovery Overlay */}
        {mediaIssue ? (
          <div className="absolute inset-x-4 top-20 z-50 flex justify-center">
            <div className="w-full max-w-sm">
              <MediaPermissionGuideCard
                issue={mediaIssue}
                onRetry={() => {
                  void (async () => {
                    const stream = await acquireMedia(facingMode);
                    if (!stream) return;
                    localStreamRef.current = stream;
                    bindLocalVideoElement(stream);
                    setCameraReady(true);
                    if (autoConnect) {
                      hasAutoConnectedRef.current = true;
                      void connectLiveCall(stream);
                    }
                  })();
                }}
                onDismiss={handleEndCall}
              />
            </div>
          </div>
        ) : mediaNotice ? (
          <div className="absolute inset-x-4 top-20 z-40 rounded-2xl border border-amber-400/45 bg-black/85 px-4 py-3 text-center text-xs font-medium text-amber-200 backdrop-blur-md">
            {mediaNotice}
          </div>
        ) : null}

        {/* iOS / Mobile Autoplay Audio Unmute Banner */}
        {audioBlocked && remoteConnected && (
          <div className="absolute inset-x-4 top-20 z-40 flex justify-center">
            <button
              type="button"
              onClick={handleUnmuteRemote}
              className="inline-flex items-center gap-2 rounded-full bg-[#ff2e88] px-5 py-2.5 text-xs font-extrabold text-white shadow-xl"
            >
              <Volume2 className="h-4 w-4" />
              <span>{ui.callTapUnmuteAudio}</span>
            </button>
          </div>
        )}

        {/* Bottom Dock: Live 2-Way Ephemeral Subtitles + Clean 4-Button Native Controls */}
        <div
          className="absolute inset-x-0 bottom-0 z-30 flex flex-col gap-3 px-4 pt-2"
          style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
        >
          {/* Floating Two-Way Translation Status & Captions Box */}
          <div className="mx-auto w-full max-w-md space-y-2">
            {/* Live Translating / Listening Status Pill */}
            <div className="flex items-center justify-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/65 px-3 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isTranslating
                      ? "animate-ping bg-[#ff4d94]"
                      : isListening
                        ? "animate-pulse bg-emerald-400"
                        : "bg-white/40"
                  }`}
                />
                <span>
                  {isTranslating
                    ? ui.callTranslating
                    : isListening
                      ? ui.callListening
                      : ui.callLiveSubtitlesReady}
                </span>
              </div>
            </div>

            {/* High-Contrast Semi-Transparent Floating Subtitle Box */}
            {(visibleCaptions.length > 0 || interimText) && (
              <div
                ref={captionBoxRef}
                className="max-h-44 space-y-2 overflow-y-auto rounded-2xl border border-white/18 bg-black/75 px-4 py-3 backdrop-blur-md"
              >
                {visibleCaptions.map((item) => {
                  const isMine = item.speaker === role;
                  const sameLine =
                    item.sourceLang === item.targetLang ||
                    item.translatedText.trim() === item.originalText.trim();
                  const primaryLine = isMine
                    ? item.originalText
                    : item.translatedText;
                  const secondaryLine = isMine
                    ? item.translatedText
                    : item.originalText;
                  const speakerTag =
                    item.speaker === "dolly" ? "VJ Dolly" : fanName;

                  return (
                    <div key={item.id} className="leading-snug" dir="auto">
                      <p
                        className={`font-extrabold text-white drop-shadow ${
                          role === "dolly" && !isMine
                            ? "text-base sm:text-lg"
                            : "text-sm sm:text-base"
                        }`}
                      >
                        <span
                          className={`mr-1.5 text-[11px] font-extrabold uppercase ${
                            item.speaker === "dolly"
                              ? "text-[#ff7bb6]"
                              : "text-emerald-300"
                          }`}
                        >
                          {speakerTag}:
                        </span>
                        {primaryLine}
                      </p>
                      {!sameLine && (
                        <p className="mt-0.5 text-xs text-white/75" dir="auto">
                          {isMine && role === "dolly" ? "→ " : ""}
                          {secondaryLine}
                        </p>
                      )}
                    </div>
                  );
                })}

                {interimText && (
                  <p className="text-xs italic text-[#ffd6e9]/90" dir="auto">
                    {interimText}…
                  </p>
                )}
              </div>
            )}

            {/* Minimal fallback caption input ONLY if browser lacks Web Speech API */}
            {!speechSupported && (
              <form
                onSubmit={handleFallbackSend}
                className="flex items-center gap-2 rounded-full border border-white/15 bg-black/65 px-3 py-1.5 backdrop-blur-md"
              >
                <input
                  type="text"
                  value={fallbackCaption}
                  onChange={(e) => setFallbackCaption(e.target.value)}
                  placeholder={ui.callTypeCaptionPlaceholder}
                  className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder-white/55 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send caption"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff4d94] text-white"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>

          {/* ONLY 4 Clean, Touch-Friendly Native Call Controls (56px × 56px) */}
          <div className="mx-auto flex w-full max-w-xs items-center justify-around py-1">
            {/* 1. Mute / Unmute Mic */}
            <button
              type="button"
              onClick={toggleMic}
              aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
              className={`flex h-14 w-14 items-center justify-center rounded-full border transition-transform active:scale-95 ${
                micOn
                  ? "border-white/20 bg-white/15 text-white backdrop-blur-md hover:bg-white/25"
                  : "border-rose-400/60 bg-rose-500/90 text-white"
              }`}
            >
              {micOn ? (
                <Mic className="h-6 w-6" />
              ) : (
                <MicOff className="h-6 w-6" />
              )}
            </button>

            {/* 2. Switch Camera (Front / Back) */}
            <button
              type="button"
              onClick={handleSwitchCamera}
              aria-label="Switch camera"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white backdrop-blur-md transition-transform hover:bg-white/25 active:scale-95"
            >
              <SwitchCamera className="h-6 w-6" />
            </button>

            {/* 3. Toggle Camera On / Off */}
            <button
              type="button"
              onClick={toggleVideo}
              aria-label={videoOn ? "Turn camera off" : "Turn camera on"}
              className={`flex h-14 w-14 items-center justify-center rounded-full border transition-transform active:scale-95 ${
                videoOn
                  ? "border-white/20 bg-white/15 text-white backdrop-blur-md hover:bg-white/25"
                  : "border-rose-400/60 bg-rose-500/90 text-white"
              }`}
            >
              {videoOn ? (
                <Video className="h-6 w-6" />
              ) : (
                <VideoOff className="h-6 w-6" />
              )}
            </button>

            {/* 4. End Call (Red Button) */}
            <button
              type="button"
              onClick={handleEndCall}
              aria-label="End video call"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-white shadow-[0_10px_28px_-4px_rgba(225,29,72,0.85)] transition-transform hover:bg-rose-500 active:scale-95"
            >
              <PhoneOff className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
