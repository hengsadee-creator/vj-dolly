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

  // Two-Way Real-Time Translation Subtitles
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

  const mergeSubtitles = useCallback((incoming: LiveCallSubtitle[]) => {
    if (!incoming.length) return;
    setSubtitles((prev) => {
      const map = new Map<string, LiveCallSubtitle>();
      for (const item of prev) map.set(item.id, item);
      for (const item of incoming) map.set(item.id, item);
      return Array.from(map.values())
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .slice(-24);
    });
  }, []);

  // Auto-scroll caption box smoothly when new translated lines arrive
  useEffect(() => {
    if (captionBoxRef.current) {
      captionBoxRef.current.scrollTop = captionBoxRef.current.scrollHeight;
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
        // Fallback 1: Relax portrait dimensions (e.g. desktop webcam)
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
          // Fallback 2: Basic video + audio
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: true,
            });
          } catch {
            // Fallback 3: Video only with clear mic warning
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

  // Attach P2P DataChannel for instant <50ms bi-directional subtitles & hangup sync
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
        } else if (payload.type === "end") {
          setCallState("ended");
          setRemoteConnected(false);
        }
      });
    },
    [mergeSubtitles]
  );

  // Connect PeerJS Video + Audio + DataChannel automatically (like LINE / IG Call)
  const connectLiveCall = useCallback(
    async (stream: MediaStream) => {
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
        // 1. Check whether the other party is already ringing with a live PeerJS ID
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
            setRemoteConnected(false);
            setCallState("ended");
          });
        });

        // Handle incoming P2P DataChannel for instant 2-way subtitles
        peer.on("connection", (conn) => {
          attachDataConnection(conn);
        });

        peer.on("open", async (openedId) => {
          if (incomingCallerPeerId) {
            // ANSWERING an incoming call -> Dial caller directly!
            setCallState("active");

            const mediaCall = peer.call(incomingCallerPeerId, stream);
            mediaCallRef.current = mediaCall;
            mediaCall.on("stream", (remoteStream) => {
              attachRemoteStream(remoteStream);
            });
            mediaCall.on("close", () => {
              setRemoteConnected(false);
              setCallState("ended");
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
                fanName,
                fanLang,
                speaker: role,
                peerId: openedId,
              }),
            }).catch(() => {});
          } else {
            // INITIATING a new call -> Register PeerJS ID & Ring peer!
            setCallState("ringing");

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
    ]
  );

  // Auto-request Camera + Mic & auto-start PeerJS Call immediately on open
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    hasAutoConnectedRef.current = false;

    const init = async () => {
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
  }, [acquireMedia, autoConnect, bindLocalVideoElement, connectLiveCall, open]);

  // Translate & broadcast spoken subtitle BOTH via Server (PostgreSQL) AND PeerJS DataChannel (<50ms)
  const publishSubtitle = useCallback(
    async (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;
      setIsTranslating(true);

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
            speaker: role,
            text: clean,
            sourceLang: speakerLang,
            targetLang,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            subtitle?: LiveCallSubtitle;
            subtitles?: LiveCallSubtitle[];
          };
          if (data.subtitle) {
            mergeSubtitles([data.subtitle]);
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
        // Backup polling handles transient glitches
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

  // Automatic Continuous Speech-to-Text for Two-Way Live Translation
  useEffect(() => {
    if (!open || !cameraReady || !micOn || callState === "ended") {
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

    rec.onstart = () => {
      if (active) setIsListening(true);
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
      setInterimText(interim);
    };

    rec.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setIsListening(false);
        setSpeechSupported(false);
        active = false;
      }
    };

    rec.onend = () => {
      setIsListening(false);
      if (active) {
        restartTimer = window.setTimeout(() => {
          if (!active) return;
          try {
            rec.start();
          } catch {
            // Browser temporarily locked audio focus; next retry will pick up
          }
        }, 450);
      }
    };

    // Short delay so WebRTC audio track binds cleanly before starting STT
    const bootTimer = window.setTimeout(() => {
      if (!active) return;
      try {
        rec.start();
        recognitionRef.current = rec;
      } catch {
        setSpeechSupported(false);
      }
    }, 600);

    return () => {
      active = false;
      window.clearTimeout(bootTimer);
      if (restartTimer !== null) window.clearTimeout(restartTimer);
      try {
        rec.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
      setIsListening(false);
    };
  }, [callState, cameraReady, micOn, open, publishSubtitle, speakerLang]);

  // Guaranteed Cloud DB backup polling every 1.2s for 2-way subtitles & hangup sync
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
          callSession?: { status?: string } | null;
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
  }, [apiBase, callState, fanId, mergeSubtitles, open]);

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

  // 4. End Call cleanly
  const handleEndCall = () => {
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

        {/* Soft Top & Bottom Gradient Scrims for Legibility (Never blocks faces) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-28 bg-gradient-to-b from-black/75 via-black/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-72 bg-gradient-to-t from-black/90 via-black/55 to-transparent"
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

        {/* Bottom Dock: Live 2-Way Subtitles + Clean 4-Button Native Controls */}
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
                className="max-h-36 space-y-1.5 overflow-y-auto rounded-2xl border border-white/15 bg-black/70 px-3.5 py-2.5 backdrop-blur-md"
              >
                {visibleCaptions.map((item) => {
                  const isMine = item.speaker === role;
                  const sameLine =
                    item.sourceLang === item.targetLang ||
                    item.translatedText.trim() === item.originalText.trim();
                  // Show the viewer's language prominently as primary line!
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
                      <p className="text-sm font-bold text-white drop-shadow">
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
                        <p className="text-[11px] text-white/75" dir="auto">
                          {secondaryLine}
                        </p>
                      )}
                    </div>
                  );
                })}

                {interimText && (
                  <p
                    className="text-xs italic text-[#ffd6e9]/90"
                    dir="auto"
                  >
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
