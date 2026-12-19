"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  Mic,
  MicOff,
  PhoneOff,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
  X,
} from "lucide-react";
import type Peer from "peerjs";
import type { DataConnection, MediaConnection } from "peerjs";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import type { SupportedLang } from "@/i18n/types";
import type {
  CallAvailabilityMode,
  LiveCallSubtitle,
} from "@/lib/chat-store";
import { translateFreeClientSide } from "@/lib/free-client-translate";
import {
  BEAUTY_PRESETS,
  createBeautyCameraProcessor,
  loadSavedBeautySettings,
  saveBeautySettings,
  type BeautyCameraProcessorHandle,
  type BeautyFilterSettings,
} from "@/lib/webgl-beauty-camera";
import { startWebRtcPcmVad } from "@/lib/webrtc-pcm-vad";
import {
  MediaPermissionGuideCard,
  type MediaCheckIssue,
} from "./MediaPermissionGuideCard";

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
  {
    urls: "turns:openrelay.metered.ca:443?transport=tcp",
    username: "openrelayproject",
    credential: "openrelayproject",
  },
];

// Cap mobile WebRTC video bitrate cleanly so 4G/5G upload never stalls or freezes
function applyMobileVideoBitrateCap(pc: RTCPeerConnection | undefined | null) {
  if (!pc || typeof pc.getSenders !== "function") return;
  const apply = () => {
    try {
      const videoSender = pc
        .getSenders()
        .find((s) => s.track && s.track.kind === "video");
      if (!videoSender || typeof videoSender.getParameters !== "function") {
        return;
      }
      const params = videoSender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      params.encodings[0].maxBitrate = 850_000; // 850 kbps = crisp 540x960@24fps on mobile 4G/5G
      params.encodings[0].maxFramerate = 24;
      params.degradationPreference = "maintain-framerate";
      void videoSender.setParameters(params).catch(() => {});
    } catch {
      // Ignore browsers that restrict setParameters
    }
  };
  apply();
  window.setTimeout(apply, 1500);
}

interface QueueInfoState {
  dollyBusy: boolean;
  dollyOnAnotherCall: boolean;
  callAvailability: CallAvailabilityMode;
  queuePosition: number;
  waitingCount: number;
}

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
  const isThaiUi = role === "dolly" || fanLang === "th";

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const rawStreamRef = useRef<MediaStream | null>(null);
  const beautyProcessorRef = useRef<BeautyCameraProcessorHandle | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const myPeerIdRef = useRef<string | null>(null);
  const remotePeerIdRef = useRef<string | null>(null);
  const mediaCallRef = useRef<MediaConnection | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const whisperWorkerRef = useRef<Worker | null>(null);
  const activeCallRoomIdRef = useRef<string | null>(null);
  const remoteConnectedRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const activeSinceWithoutMediaRef = useRef<number | null>(null);
  const pollInFlightRef = useRef(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const hasAutoConnectedRef = useRef(false);
  const endedTransitionRef = useRef(false);
  const captionBoxRef = useRef<HTMLDivElement>(null);

  // Keep latest dynamic props in a ref so parent re-renders NEVER reset an active WebRTC call!
  const propsRef = useRef({
    fanName,
    fanLang,
    adminPin,
    autoConnect,
    callMediaBlockedErr: ui.callMediaBlockedErr,
    callMicPermissionWarn: ui.callMicPermissionWarn,
  });
  useEffect(() => {
    propsRef.current = {
      fanName,
      fanLang,
      adminPin,
      autoConnect,
      callMediaBlockedErr: ui.callMediaBlockedErr,
      callMicPermissionWarn: ui.callMicPermissionWarn,
    };
  }, [
    adminPin,
    autoConnect,
    fanLang,
    fanName,
    ui.callMediaBlockedErr,
    ui.callMicPermissionWarn,
  ]);

  // GPU WebGL 17-Tap Bilateral Skin-Smoothing Beauty Settings
  const [beautySettings, setBeautySettings] = useState<BeautyFilterSettings>(
    () => loadSavedBeautySettings(role)
  );
  const beautySettingsRef = useRef<BeautyFilterSettings>(beautySettings);
  const [beautyDrawerOpen, setBeautyDrawerOpen] = useState(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [streamVersion, setStreamVersion] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [mediaIssue, setMediaIssue] = useState<MediaCheckIssue>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);

  const [callState, setCallState] = useState<
    "connecting" | "ringing" | "active" | "ended"
  >("connecting");
  const [remoteConnected, setRemoteConnected] = useState(false);
  const [connectionHealth, setConnectionHealth] = useState<
    "connecting" | "good" | "reconnecting"
  >("connecting");
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [swapPip, setSwapPip] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [waitSeconds, setWaitSeconds] = useState(0);
  const [autoExitSeconds, setAutoExitSeconds] = useState(2);

  // Continuous Multi-Caller Queue Status
  const [queueInfo, setQueueInfo] = useState<QueueInfoState>({
    dollyBusy: false,
    dollyOnAnotherCall: false,
    callAvailability: "online",
    queuePosition: 0,
    waitingCount: 0,
  });

  // Strictly Ephemeral In-Memory Subtitles + Client-Side Whisper Engine Status (100% Free, Zero API Keys)
  const [subtitles, setSubtitles] = useState<LiveCallSubtitle[]>([]);
  const [engineStatus, setEngineStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [engineProgress, setEngineProgress] = useState(0);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  const speakerLang: SupportedLang = role === "dolly" ? "th" : fanLang;
  const targetLang: SupportedLang = role === "dolly" ? fanLang : "th";
  const isSameLang = speakerLang === targetLang;
  const isCallEnded = callState === "ended";
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";

  const peerDisplayName = role === "dolly" ? fanName : "VJ Dolly";

  // Keep mobile screen awake throughout video call (prevents iOS/Android sleep-throttling WebRTC!)
  useEffect(() => {
    if (!open || isCallEnded || typeof navigator === "undefined") return;
    let released = false;

    const acquireWakeLock = async () => {
      try {
        const wl = (
          navigator as Navigator & {
            wakeLock?: {
              request: (type: "screen") => Promise<{ release: () => Promise<void> }>;
            };
          }
        ).wakeLock;
        if (!wl || released) return;
        wakeLockRef.current = await wl.request("screen");
      } catch {
        // Ignore unsupported / battery-saver restriction
      }
    };

    void acquireWakeLock();
    const onVisibility = () => {
      if (!document.hidden && !released) {
        void acquireWakeLock();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, [isCallEnded, open]);

  // Update GPU Beauty Shader in real time (zero stream restart!)
  const applyBeautyUpdate = useCallback(
    (patch: Partial<BeautyFilterSettings>, persist = true) => {
      setBeautySettings((prev) => {
        const next: BeautyFilterSettings = { ...prev, ...patch };
        beautySettingsRef.current = next;
        beautyProcessorRef.current?.updateSettings(next);
        if (persist) {
          saveBeautySettings(role, next);
        }
        return next;
      });
    },
    [role]
  );

  // Strict Zero-Leak Wipe Helper
  const wipeCaptions = useCallback(() => {
    setSubtitles([]);
    setIsVoiceActive(false);
    setIsTranslating(false);
    try {
      whisperWorkerRef.current?.postMessage({ type: "reset" });
    } catch {
      // Ignore
    }
  }, []);

  // Full Hardware, WebGL Processor & Video Element Cleanup (Eliminates Black Screen & Camera Leaks!)
  const releaseAllMediaResources = useCallback(() => {
    if (beautyProcessorRef.current) {
      try {
        beautyProcessorRef.current.stop();
      } catch {
        // Ignore
      }
      beautyProcessorRef.current = null;
    }
    if (rawStreamRef.current) {
      rawStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore
        }
      });
      rawStreamRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore
        }
      });
      localStreamRef.current = null;
    }
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore
        }
      });
      remoteStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.pause();
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.pause();
      remoteVideoRef.current.srcObject = null;
    }
    if (mediaCallRef.current) {
      try {
        mediaCallRef.current.close();
      } catch {
        // Ignore
      }
      mediaCallRef.current = null;
    }
    if (dataConnRef.current) {
      try {
        dataConnRef.current.close();
      } catch {
        // Ignore
      }
      dataConnRef.current = null;
    }
    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // Ignore
      }
      peerRef.current = null;
    }
    myPeerIdRef.current = null;
    remotePeerIdRef.current = null;
    remoteConnectedRef.current = false;
    activeSinceWithoutMediaRef.current = null;
  }, []);

  // Unified Clean Call Termination -> Stops Media, Clears Video Elements, Wipes History, Shows Call Ended Summary Card
  const terminateCallToEndedCard = useCallback(
    (notifyRemoteAndServer: boolean) => {
      if (endedTransitionRef.current) return;
      endedTransitionRef.current = true;

      const endingRoomId = activeCallRoomIdRef.current ?? undefined;
      const pin = propsRef.current.adminPin;

      if (notifyRemoteAndServer) {
        if (dataConnRef.current?.open) {
          try {
            dataConnRef.current.send({ type: "end", callRoomId: endingRoomId });
          } catch {
            // Ignore
          }
        }
        void fetch(`${apiBase}/api/call`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(pin ? { "x-dolly-admin-pin": pin } : {}),
          },
          body: JSON.stringify({
            action: "end",
            fanId,
            callRoomId: endingRoomId,
            speaker: role,
          }),
        }).catch(() => {});
      }

      releaseAllMediaResources();
      wipeCaptions();
      activeCallRoomIdRef.current = null;
      setBeautyDrawerOpen(false);
      setCameraReady(false);
      setRemoteConnected(false);
      setConnectionHealth("connecting");
      setAutoExitSeconds(2);
      setCallState("ended");
    },
    [apiBase, fanId, releaseAllMediaResources, role, wipeCaptions]
  );

  // Auto-return cleanly to Home / VJ Studio 2 seconds after Call Ended so user is NEVER stuck
  useEffect(() => {
    if (!open || callState !== "ended") return;
    const tick1 = window.setTimeout(() => setAutoExitSeconds(1), 1000);
    const exitTimer = window.setTimeout(() => {
      onClose();
    }, 2200);
    return () => {
      window.clearTimeout(tick1);
      window.clearTimeout(exitTimer);
    };
  }, [callState, onClose, open]);

  // Room-Isolated Subtitle Merge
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

  useEffect(() => {
    if (captionBoxRef.current) {
      captionBoxRef.current.scrollTop = captionBoxRef.current.scrollHeight;
    }
  }, [subtitles.length]);

  useEffect(() => {
    if (!open) return;
    const handleUnload = () => {
      wipeCaptions();
      releaseAllMediaResources();
      activeCallRoomIdRef.current = null;
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, [open, releaseAllMediaResources, wipeCaptions]);

  // Call duration timer while connected
  useEffect(() => {
    if (!remoteConnected || callState === "ended") return;
    const id = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [callState, remoteConnected]);

  // Continuous waiting queue timer while ringing
  useEffect(() => {
    if (callState !== "ringing") return;
    const id = window.setInterval(() => {
      setWaitSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [callState]);

  const formatDuration = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const bindLocalVideoElement = useCallback((stream: MediaStream | null) => {
    if (!localVideoRef.current || !stream) return;
    localVideoRef.current.srcObject = stream;
    localVideoRef.current.muted = true;
    localVideoRef.current.playsInline = true;
    void localVideoRef.current.play().catch(() => {});
  }, []);

  const attachRemoteStream = useCallback((stream: MediaStream) => {
    remoteStreamRef.current = stream;
    remoteConnectedRef.current = true;
    reconnectAttemptsRef.current = 0;
    activeSinceWithoutMediaRef.current = null;
    setRemoteConnected(true);
    setConnectionHealth("good");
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

  useEffect(() => {
    if (callState === "ended") return;
    if (localStreamRef.current) bindLocalVideoElement(localStreamRef.current);
    if (remoteStreamRef.current && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
      remoteVideoRef.current.muted = false;
      remoteVideoRef.current.playsInline = true;
      void remoteVideoRef.current.play().catch(() => {
        setAudioBlocked(true);
      });
    }
  }, [swapPip, remoteConnected, callState, bindLocalVideoElement]);

  // Acquire True Unzoomed Portrait 9:16 Camera + Microphone ONCE
  // Uses mobile-optimal 24fps 720x1280 ideal + minimum hardware zoom (never overheats phone or zooms face!)
  const acquireMedia = useCallback(
    async (
      targetFacing: "user" | "environment"
    ): Promise<MediaStream | null> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaIssue("unsupported");
        setMediaNotice(propsRef.current.callMediaBlockedErr);
        return null;
      }

      setMediaNotice(null);
      setMediaIssue(null);
      let stream: MediaStream | null = null;

      const audioConstraints: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      };

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 720, max: 1080 },
            height: { ideal: 1280, max: 1920 },
            aspectRatio: { ideal: 9 / 16 },
            frameRate: { ideal: 24, max: 24 },
            resizeMode: "none",
          } as MediaTrackConstraints,
          audio: audioConstraints,
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              aspectRatio: { ideal: 9 / 16 },
              width: { ideal: 540 },
              height: { ideal: 960 },
              frameRate: { ideal: 24, max: 24 },
            },
            audio: audioConstraints,
          });
        } catch {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: targetFacing },
              audio: audioConstraints,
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
                setMediaNotice(propsRef.current.callMicPermissionWarn);
              } catch {
                setMediaIssue("denied");
                setMediaNotice(propsRef.current.callMediaBlockedErr);
                return null;
              }
            }
          }
        }
      }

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

  // Pipe raw camera stream through GPU WebGL 17-Tap Bilateral Skin-Smoothing Shader (540x960 @ 24fps)
  const mountBeautyPipeline = useCallback(
    (rawStream: MediaStream): MediaStream => {
      if (beautyProcessorRef.current) {
        try {
          beautyProcessorRef.current.stop();
        } catch {
          // Ignore
        }
        beautyProcessorRef.current = null;
      }

      rawStreamRef.current = rawStream;

      if (rawStream.getVideoTracks().length === 0) {
        localStreamRef.current = rawStream;
        return rawStream;
      }

      try {
        const processor = createBeautyCameraProcessor({
          rawStream,
          initialSettings: beautySettingsRef.current,
        });
        beautyProcessorRef.current = processor;
        localStreamRef.current = processor.outputStream;
        return processor.outputStream;
      } catch {
        localStreamRef.current = rawStream;
        return rawStream;
      }
    },
    []
  );

  // Translate transcribed speech via 100% Free Client-Side Google Neural MT (~100ms, Zero API Keys)
  const dispatchTranscribedSpeech = useCallback(
    async (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean || endedTransitionRef.current) return;
      setIsTranslating(true);

      const { adminPin: pin, fanLang: currentFanLang } = propsRef.current;

      try {
        const clientTranslated = await translateFreeClientSide({
          text: clean,
          sourceLang: speakerLang,
          targetLang,
        });

        const roomId = activeCallRoomIdRef.current ?? undefined;
        const instantSub: LiveCallSubtitle = {
          id: `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
          callRoomId: roomId,
          speaker: role,
          originalText: clean,
          translatedText: clientTranslated || clean,
          sourceLang: speakerLang,
          targetLang,
          createdAt: new Date().toISOString(),
        };

        if (clientTranslated) {
          mergeSubtitles([instantSub]);
          if (dataConnRef.current?.open) {
            dataConnRef.current.send({
              type: "subtitle",
              callRoomId: roomId,
              subtitle: instantSub,
            });
          }
        }

        const res = await fetch(`${apiBase}/api/call`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(pin ? { "x-dolly-admin-pin": pin } : {}),
          },
          body: JSON.stringify({
            action: "subtitle",
            fanId,
            fanLang: currentFanLang,
            callRoomId: roomId,
            speaker: role,
            text: clean,
            sourceLang: speakerLang,
            targetLang,
            preTranslatedText: clientTranslated || undefined,
            subtitleId: instantSub.id,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            callRoomId?: string;
            subtitle?: LiveCallSubtitle;
          };
          if (data.callRoomId && !activeCallRoomIdRef.current) {
            activeCallRoomIdRef.current = data.callRoomId;
          }
          if (data.subtitle) {
            mergeSubtitles([data.subtitle]);
            if (!clientTranslated && dataConnRef.current?.open) {
              dataConnRef.current.send({
                type: "subtitle",
                callRoomId: activeCallRoomIdRef.current ?? data.callRoomId,
                subtitle: data.subtitle,
              });
            }
          }
        }
      } catch {
        // Transient network hiccup ignored cleanly
      } finally {
        setIsTranslating(false);
      }
    },
    [apiBase, fanId, mergeSubtitles, role, speakerLang, targetLang]
  );

  const dispatchSpeechRef = useRef(dispatchTranscribedSpeech);
  useEffect(() => {
    dispatchSpeechRef.current = dispatchTranscribedSpeech;
  }, [dispatchTranscribedSpeech]);

  // Boot Dedicated Client-Side Whisper Web Worker ONCE per call (NEVER restarts on connecting->ringing->active!)
  // Delayed 2.5s so camera + WebRTC ICE handshake gets 100% of mobile CPU & bandwidth first!
  useEffect(() => {
    if (!open || isCallEnded || typeof Worker === "undefined") {
      return;
    }

    let worker: Worker | null = null;
    let warmupTimer: number | null = null;
    try {
      worker = new Worker("/workers/whisper-worker.mjs", { type: "module" });
      whisperWorkerRef.current = worker;

      worker.onmessage = (event: MessageEvent) => {
        const msg = event.data as {
          type?: string;
          status?: "loading" | "ready" | "error";
          progress?: number;
          text?: string;
        };

        if (msg.type === "status") {
          if (msg.status === "loading") {
            setEngineStatus("loading");
            if (typeof msg.progress === "number") {
              setEngineProgress(msg.progress);
            }
          } else if (msg.status === "ready") {
            setEngineStatus("ready");
            setEngineProgress(100);
          } else if (msg.status === "error") {
            setEngineStatus("error");
          }
        } else if (msg.type === "transcript" && msg.text?.trim()) {
          void dispatchSpeechRef.current(msg.text);
        }
      };

      worker.onerror = () => {
        setEngineStatus("error");
      };

      // Stagger model warmup slightly after WebRTC media/ICE starts so handshake stays instant
      warmupTimer = window.setTimeout(() => {
        worker?.postMessage({ type: "warmup", language: speakerLang });
      }, 2200);
    } catch {
      const errTimer = window.setTimeout(() => setEngineStatus("error"), 0);
      return () => window.clearTimeout(errTimer);
    }

    return () => {
      if (warmupTimer !== null) {
        window.clearTimeout(warmupTimer);
      }
      if (worker) {
        try {
          worker.terminate();
        } catch {
          // Ignore
        }
      }
      if (whisperWorkerRef.current === worker) {
        whisperWorkerRef.current = null;
      }
    };
  }, [isCallEnded, open, speakerLang]);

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
            return;
          }
          mergeSubtitles([payload.subtitle]);
        } else if (payload.type === "end") {
          if (
            !payload.callRoomId ||
            !activeCallRoomIdRef.current ||
            payload.callRoomId === activeCallRoomIdRef.current
          ) {
            terminateCallToEndedCard(false);
          }
        }
      });
    },
    [mergeSubtitles, terminateCallToEndedCard]
  );

  // Bind a MediaConnection with adaptive bitrate cap, ICE health monitor, and automatic network-blip recovery!
  const bindMediaConnection = useCallback(
    (initialCall: MediaConnection, initialRemotePeerId: string) => {
      const attachCall = (call: MediaConnection, remotePeerId: string) => {
        mediaCallRef.current = call;
        if (remotePeerId) {
          remotePeerIdRef.current = remotePeerId;
        }

        const attemptRedial = (targetId: string) => {
          if (endedTransitionRef.current || reconnectAttemptsRef.current >= 4) {
            return;
          }
          const peer = peerRef.current;
          const stream = localStreamRef.current;
          if (!peer || peer.destroyed || !stream) return;

          reconnectAttemptsRef.current += 1;
          setConnectionHealth("reconnecting");

          window.setTimeout(() => {
            if (
              endedTransitionRef.current ||
              !peerRef.current ||
              peerRef.current.destroyed
            ) {
              return;
            }
            try {
              if (peerRef.current.disconnected) {
                peerRef.current.reconnect();
              }
              const nextStream = localStreamRef.current ?? stream;
              const retryCall = peerRef.current.call(targetId, nextStream);
              if (retryCall) {
                attachCall(retryCall, targetId);
              }
              if (!dataConnRef.current?.open) {
                const retryData = peerRef.current.connect(targetId, {
                  reliable: true,
                });
                attachDataConnection(retryData);
              }
            } catch {
              // Next retry or server poll will recover
            }
          }, 1800 * reconnectAttemptsRef.current);
        };

        call.on("stream", (remoteStream) => {
          attachRemoteStream(remoteStream);
          applyMobileVideoBitrateCap(call.peerConnection);
        });

        const pc = call.peerConnection;
        if (pc) {
          applyMobileVideoBitrateCap(pc);
          pc.oniceconnectionstatechange = () => {
            if (endedTransitionRef.current || mediaCallRef.current !== call) {
              return;
            }
            const st = pc.iceConnectionState;
            if (st === "connected" || st === "completed") {
              setConnectionHealth("good");
              reconnectAttemptsRef.current = 0;
            } else if (st === "disconnected") {
              setConnectionHealth("reconnecting");
              window.setTimeout(() => {
                if (
                  !endedTransitionRef.current &&
                  mediaCallRef.current === call &&
                  pc.iceConnectionState === "disconnected"
                ) {
                  try {
                    pc.restartIce?.();
                  } catch {
                    // Ignore
                  }
                }
              }, 1200);
            } else if (st === "failed") {
              setConnectionHealth("reconnecting");
              try {
                pc.restartIce?.();
              } catch {
                // Ignore
              }
              if (remotePeerIdRef.current) {
                attemptRedial(remotePeerIdRef.current);
              }
            }
          };
        }

        // CRITICAL STABILITY FIX: On transient WebRTC close, verify with server BEFORE ending the call!
        call.on("close", () => {
          if (endedTransitionRef.current || mediaCallRef.current !== call) return;
          setConnectionHealth("reconnecting");

          window.setTimeout(() => {
            if (endedTransitionRef.current || mediaCallRef.current !== call) {
              return;
            }
            void (async () => {
              try {
                const myRoomId = activeCallRoomIdRef.current;
                const res = await fetch(
                  `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}${
                    myRoomId ? `&callRoomId=${encodeURIComponent(myRoomId)}` : ""
                  }`,
                  { cache: "no-store" }
                );
                if (!res.ok || endedTransitionRef.current) return;
                const d = (await res.json()) as {
                  callSession?: {
                    status?: string;
                    callRoomId?: string;
                    callerPeerId?: string;
                    calleePeerId?: string;
                  } | null;
                };
                const sess = d.callSession;
                if (
                  !sess ||
                  sess.status === "ended" ||
                  (myRoomId && sess.callRoomId && sess.callRoomId !== myRoomId)
                ) {
                  terminateCallToEndedCard(false);
                  return;
                }
                // Call is STILL active on server -> recover automatically instead of kicking users out!
                const targetPeer =
                  role === "dolly"
                    ? sess.callerPeerId || remotePeerIdRef.current
                    : sess.calleePeerId || remotePeerIdRef.current;
                if (targetPeer) {
                  attemptRedial(targetPeer);
                }
              } catch {
                if (remotePeerIdRef.current) {
                  attemptRedial(remotePeerIdRef.current);
                }
              }
            })();
          }, 1500);
        });
      };

      attachCall(initialCall, initialRemotePeerId);
    },
    [
      apiBase,
      attachDataConnection,
      attachRemoteStream,
      fanId,
      role,
      terminateCallToEndedCard,
    ]
  );

  // Connect PeerJS Video + Audio + DataChannel inside unique single-use callRoomId (UUID v4)
  const connectLiveCall = useCallback(
    async (stream: MediaStream) => {
      endedTransitionRef.current = false;
      reconnectAttemptsRef.current = 0;
      remoteConnectedRef.current = false;
      activeSinceWithoutMediaRef.current = null;
      wipeCaptions();
      activeCallRoomIdRef.current = null;
      setCallState("connecting");
      setConnectionHealth("connecting");
      setRemoteConnected(false);
      setAudioBlocked(false);
      setCallSeconds(0);
      setWaitSeconds(0);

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

      const { adminPin: pin, fanName: curFanName, fanLang: curFanLang } =
        propsRef.current;

      try {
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
          dollyBusy?: boolean;
          dollyOnAnotherCall?: boolean;
          callAvailability?: CallAvailabilityMode;
          queuePosition?: number;
          waitingCount?: number;
        };

        setQueueInfo({
          dollyBusy: Boolean(checkData.dollyBusy),
          dollyOnAnotherCall: Boolean(checkData.dollyOnAnotherCall),
          callAvailability: checkData.callAvailability ?? "online",
          queuePosition: checkData.queuePosition ?? 0,
          waitingCount: checkData.waitingCount ?? 0,
        });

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

        const { Peer: PeerCtor } = await import("peerjs");
        const safeCleanId = fanId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 14);
        const myPeerId = `vjdolly-${role}-${safeCleanId}-${Date.now().toString(36)}`;

        const peer = new PeerCtor(myPeerId, {
          host: "0.peerjs.com",
          port: 443,
          path: "/",
          secure: true,
          pingInterval: 5000,
          config: {
            iceServers: ICE_SERVERS,
            iceCandidatePoolSize: 8,
            bundlePolicy: "max-bundle",
            rtcpMuxPolicy: "require",
          },
        });
        peerRef.current = peer;

        peer.on("error", (err) => {
          console.warn("[VideoCall] Peer error:", err);
          if (!endedTransitionRef.current && peerRef.current === peer) {
            if (err.type === "network" || err.type === "server-error") {
              window.setTimeout(() => {
                if (!endedTransitionRef.current && !peer.destroyed && peer.disconnected) {
                  try {
                    peer.reconnect();
                  } catch {
                    // Ignore
                  }
                }
              }, 2000);
            }
          }
        });

        // Keep signaling alive across mobile Wi-Fi <-> 4G/5G handoffs!
        peer.on("disconnected", () => {
          if (!endedTransitionRef.current && peerRef.current === peer) {
            window.setTimeout(() => {
              if (!endedTransitionRef.current && !peer.destroyed) {
                try {
                  peer.reconnect();
                } catch {
                  // Ignore
                }
              }
            }, 1500);
          }
        });

        peer.on("call", (incomingCall) => {
          const activeStream = localStreamRef.current ?? stream;
          incomingCall.answer(activeStream);
          bindMediaConnection(incomingCall, incomingCall.peer);
        });

        peer.on("connection", (conn) => {
          attachDataConnection(conn);
        });

        peer.on("open", async (openedId) => {
          myPeerIdRef.current = openedId;

          if (incomingCallerPeerId) {
            if (incomingRoomId) {
              activeCallRoomIdRef.current = incomingRoomId;
            }
            remotePeerIdRef.current = incomingCallerPeerId;
            setCallState("active");

            const activeStream = localStreamRef.current ?? stream;
            const mediaCall = peer.call(incomingCallerPeerId, activeStream);
            bindMediaConnection(mediaCall, incomingCallerPeerId);

            const dataConn = peer.connect(incomingCallerPeerId, {
              reliable: true,
            });
            attachDataConnection(dataConn);

            const acceptRes = await fetch(`${apiBase}/api/call`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(pin ? { "x-dolly-admin-pin": pin } : {}),
              },
              body: JSON.stringify({
                action: "accept",
                fanId,
                fanName: curFanName,
                fanLang: curFanLang,
                speaker: role,
                peerId: openedId,
              }),
            }).catch(() => null);
            if (acceptRes?.ok) {
              const d = (await acceptRes.json()) as { callRoomId?: string };
              if (d.callRoomId) activeCallRoomIdRef.current = d.callRoomId;
            }

            // If initial PeerJS dial got dropped in transit, retry once cleanly after 4.5s
            window.setTimeout(() => {
              if (
                !endedTransitionRef.current &&
                !remoteConnectedRef.current &&
                peerRef.current === peer &&
                !peer.destroyed
              ) {
                const retryStream = localStreamRef.current ?? stream;
                const retryCall = peer.call(incomingCallerPeerId, retryStream);
                bindMediaConnection(retryCall, incomingCallerPeerId);
              }
            }, 4500);
          } else {
            // Register brand-new callRoomId FIRST before polling can react to ended sessions!
            const reqRes = await fetch(`${apiBase}/api/call`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(pin ? { "x-dolly-admin-pin": pin } : {}),
              },
              body: JSON.stringify({
                action: "request",
                fanId,
                fanName: curFanName,
                fanLang: curFanLang,
                speaker: role,
                peerId: openedId,
              }),
            }).catch(() => null);
            if (reqRes?.ok) {
              const d = (await reqRes.json()) as {
                callRoomId?: string;
                dollyBusy?: boolean;
                dollyOnAnotherCall?: boolean;
                callAvailability?: CallAvailabilityMode;
                queuePosition?: number;
                waitingCount?: number;
              };
              if (d.callRoomId) activeCallRoomIdRef.current = d.callRoomId;
              setQueueInfo({
                dollyBusy: Boolean(d.dollyBusy),
                dollyOnAnotherCall: Boolean(d.dollyOnAnotherCall),
                callAvailability: d.callAvailability ?? "online",
                queuePosition: d.queuePosition ?? 1,
                waitingCount: d.waitingCount ?? 1,
              });
            }
            if (!endedTransitionRef.current) {
              setCallState("ringing");
            }
          }
        });
      } catch {
        setCallState("ringing");
      }
    },
    [
      apiBase,
      attachDataConnection,
      bindMediaConnection,
      fanId,
      role,
      wipeCaptions,
    ]
  );

  // Auto-request Camera + Mic, boot WebGL Beauty Pipeline & auto-start PeerJS Call ONCE on open
  // Strictly keyed to [open, fanId, role] so parent re-renders NEVER tear down an active call!
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    hasAutoConnectedRef.current = false;
    endedTransitionRef.current = false;

    const init = async () => {
      wipeCaptions();
      activeCallRoomIdRef.current = null;
      const rawStream = await acquireMedia("user");
      if (cancelled) {
        rawStream?.getTracks().forEach((t) => t.stop());
        return;
      }
      if (!rawStream) return;

      const outputStream = mountBeautyPipeline(rawStream);
      bindLocalVideoElement(outputStream);
      setCameraReady(true);
      setStreamVersion((v) => v + 1);

      if (propsRef.current.autoConnect && !hasAutoConnectedRef.current) {
        hasAutoConnectedRef.current = true;
        void connectLiveCall(outputStream);
      }
    };

    void init();

    return () => {
      cancelled = true;
      wipeCaptions();
      releaseAllMediaResources();
      activeCallRoomIdRef.current = null;
      setCameraReady(false);
      setRemoteConnected(false);
      setConnectionHealth("connecting");
      setCallState("connecting");
      setCallSeconds(0);
      setWaitSeconds(0);
    };
  }, [
    acquireMedia,
    bindLocalVideoElement,
    connectLiveCall,
    fanId,
    mountBeautyPipeline,
    open,
    releaseAllMediaResources,
    role,
    wipeCaptions,
  ]);

  // ZERO-MIC-CONFLICT WEBRTC AUDIO TAP -> 16kHz MONO PCM + VAD -> CLIENT-SIDE WHISPER WORKER
  // Runs ONLY once both parties are connected (remoteConnected = true) so ringing/handshake uses 0% Whisper CPU!
  const isPcmTapActive =
    open && cameraReady && remoteConnected && micOn && !isCallEnded;

  useEffect(() => {
    if (!isPcmTapActive) return;
    const stream = rawStreamRef.current ?? localStreamRef.current;
    if (!stream || stream.getAudioTracks().length === 0) return;

    const handle = startWebRtcPcmVad({
      stream,
      onVoiceActivityChange: (active) => setIsVoiceActive(active),
      onSpeechSegment: (pcm16k) => {
        const worker = whisperWorkerRef.current;
        if (!worker || endedTransitionRef.current) return;
        worker.postMessage(
          {
            type: "transcribe",
            requestId: Date.now(),
            audio: pcm16k,
            language: speakerLang,
          },
          [pcm16k.buffer]
        );
      },
    });

    return () => {
      handle.stop();
    };
  }, [isPcmTapActive, speakerLang, streamVersion]);

  // Continuous Keep-Alive Heartbeat every 15s while ringing or active (prevents long-queue timeout!)
  useEffect(() => {
    if (!open || (callState !== "ringing" && callState !== "active")) return;
    const id = window.setInterval(() => {
      const roomId = activeCallRoomIdRef.current;
      if (!roomId || endedTransitionRef.current) return;
      const pin = propsRef.current.adminPin;
      void fetch(`${apiBase}/api/call`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(pin ? { "x-dolly-admin-pin": pin } : {}),
        },
        body: JSON.stringify({
          action: "heartbeat",
          fanId,
          callRoomId: roomId,
          peerId: myPeerIdRef.current ?? undefined,
          speaker: role,
        }),
      }).catch(() => {});
    }, 15_000);
    return () => window.clearInterval(id);
  }, [apiBase, callState, fanId, open, role]);

  // Adaptive Room-Scoped Backup Polling (2s while ringing -> 4s once P2P connected)
  // + Two-Way Fallback Catch-Up Dial + Strict Room-Matched Hangup Detection
  useEffect(() => {
    if (!open || isCallEnded) return;
    let active = true;

    const poll = async () => {
      if (pollInFlightRef.current) return;
      pollInFlightRef.current = true;
      try {
        const myRoomId = activeCallRoomIdRef.current;
        const roomParam = myRoomId
          ? `&callRoomId=${encodeURIComponent(myRoomId)}`
          : "";
        const res = await fetch(
          `${apiBase}/api/call?fanId=${encodeURIComponent(fanId)}${roomParam}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          callSession?: {
            status?: string;
            callRoomId?: string;
            callId?: string;
            calleePeerId?: string;
            callerPeerId?: string;
          } | null;
          subtitles?: LiveCallSubtitle[];
          dollyBusy?: boolean;
          dollyOnAnotherCall?: boolean;
          callAvailability?: CallAvailabilityMode;
          queuePosition?: number;
          waitingCount?: number;
        };

        if (typeof data.dollyBusy === "boolean") {
          setQueueInfo({
            dollyBusy: data.dollyBusy,
            dollyOnAnotherCall: Boolean(data.dollyOnAnotherCall),
            callAvailability: data.callAvailability ?? "online",
            queuePosition: data.queuePosition ?? 0,
            waitingCount: data.waitingCount ?? 0,
          });
        }

        if (data.subtitles?.length) {
          mergeSubtitles(data.subtitles);
        }

        const remoteRoomId =
          data.callSession?.callRoomId ?? data.callSession?.callId;

        // TWO-WAY CATCH-UP HANDSHAKE:
        // If Dolly accepted on server (status === "active") with calleePeerId, but her PeerJS dial didn't reach fan within 3.5s,
        // fan automatically dials Dolly's calleePeerId to guarantee connection!
        if (
          role === "fan" &&
          myRoomId &&
          remoteRoomId === myRoomId &&
          data.callSession?.status === "active" &&
          data.callSession.calleePeerId &&
          !remoteConnectedRef.current
        ) {
          if (activeSinceWithoutMediaRef.current === null) {
            activeSinceWithoutMediaRef.current = Date.now();
          } else if (
            Date.now() - activeSinceWithoutMediaRef.current >= 3500 &&
            peerRef.current &&
            !peerRef.current.destroyed &&
            localStreamRef.current
          ) {
            activeSinceWithoutMediaRef.current = Date.now() + 8000; // cooldown before next retry
            const targetId = data.callSession.calleePeerId;
            const catchupCall = peerRef.current.call(
              targetId,
              localStreamRef.current
            );
            if (catchupCall) {
              bindMediaConnection(catchupCall, targetId);
            }
            if (!dataConnRef.current?.open) {
              const catchupData = peerRef.current.connect(targetId, {
                reliable: true,
              });
              attachDataConnection(catchupData);
            }
          }
        }

        // CRITICAL BOUNCE FIX: ONLY end call if the server's "ended" session matches THIS EXACT active callRoomId!
        if (
          myRoomId &&
          remoteRoomId &&
          remoteRoomId === myRoomId &&
          data.callSession?.status === "ended" &&
          (callState === "ringing" || callState === "active")
        ) {
          terminateCallToEndedCard(false);
        }
      } catch {
        // Retry on next tick
      } finally {
        pollInFlightRef.current = false;
      }
    };

    const intervalMs = remoteConnected ? 4000 : 2000;
    const initId = window.setTimeout(() => void poll(), 500);
    const id = window.setInterval(() => void poll(), intervalMs);
    return () => {
      active = false;
      window.clearTimeout(initId);
      window.clearInterval(id);
    };
  }, [
    apiBase,
    attachDataConnection,
    bindMediaConnection,
    callState,
    fanId,
    isCallEnded,
    mergeSubtitles,
    open,
    remoteConnected,
    role,
    terminateCallToEndedCard,
  ]);

  // 1. Toggle Mic (Mute / Unmute)
  const toggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    rawStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  // 2. Switch Camera (Front / Back) live without dropping WebRTC stream or WebGL Beauty Shader
  const handleSwitchCamera = async () => {
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);

    const newRawStream = await acquireMedia(nextFacing);
    if (!newRawStream) return;

    const oldRawStream = rawStreamRef.current;
    const newOutputStream = mountBeautyPipeline(newRawStream);

    const newVideoTrack = newOutputStream.getVideoTracks()[0];
    const newAudioTrack = newRawStream.getAudioTracks()[0];

    if (newVideoTrack) newVideoTrack.enabled = videoOn;
    if (newAudioTrack) newAudioTrack.enabled = micOn;

    const peerConn = mediaCallRef.current?.peerConnection;
    if (peerConn) {
      if (newVideoTrack) {
        const videoSender = peerConn
          .getSenders()
          .find((s) => s.track?.kind === "video");
        if (videoSender) {
          await videoSender.replaceTrack(newVideoTrack).catch(() => {});
        }
      }
      if (newAudioTrack) {
        const audioSender = peerConn
          .getSenders()
          .find((s) => s.track?.kind === "audio");
        if (audioSender) {
          await audioSender.replaceTrack(newAudioTrack).catch(() => {});
        }
      }
    }

    oldRawStream?.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // Ignore
      }
    });

    bindLocalVideoElement(newOutputStream);
    setStreamVersion((v) => v + 1);
  };

  // 3. Toggle Camera (On / Off)
  const toggleVideo = () => {
    const next = !videoOn;
    setVideoOn(next);
    rawStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
  };

  // 4. End Call cleanly -> Stops tracks, clears video, wipes captions, shows Call Ended summary & returns!
  const handleEndCall = () => {
    terminateCallToEndedCard(true);
  };

  const handleUnmuteRemote = () => {
    if (!remoteVideoRef.current) return;
    remoteVideoRef.current.muted = false;
    void remoteVideoRef.current
      .play()
      .then(() => setAudioBlocked(false))
      .catch(() => {});
  };

  if (!open) return null;

  // CLEAN "CALL ENDED" SUMMARY CARD (Replaces dark video screen immediately on hangup/remote disconnect!)
  if (callState === "ended") {
    const backBtnLabel =
      role === "dolly"
        ? "กลับหน้า Dolly VJ Studio"
        : isThaiUi
          ? "กลับหน้าหลัก"
          : ui.callBackHome;

    return (
      <div
        id="call-ended-summary-overlay"
        className="fixed inset-0 z-[110] flex items-center justify-center px-5"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(255, 46, 136, 0.24) 0%, rgba(10, 8, 15, 0.96) 58%, rgba(6, 5, 10, 0.99) 100%)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
        }}
      >
        <div className="glass-dolly w-full max-w-sm rounded-[34px] border border-[#ff4d94]/40 p-7 text-center shadow-[0_24px_80px_-16px_rgba(255,46,136,0.5)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#ffb6d9]/30 bg-[#ff4d94]/20 text-[#ff7bb6]">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <h2 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#fff5f9]">
            {isThaiUi ? "วางสายเรียบร้อยแล้ว" : ui.callEnded}
          </h2>

          <p className="mt-1.5 text-sm font-medium text-[#ffd6e9]">
            {peerDisplayName}
            {callSeconds > 0 ? ` · ${formatDuration(callSeconds)}` : ""}
          </p>

          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/14 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {isThaiUi
                ? "ล้างข้อความแปลภาษาทั้งหมดเรียบร้อยแล้ว"
                : "All live captions wiped cleanly"}
            </span>
          </div>

          <button
            id="call-ended-back-btn"
            type="button"
            onClick={onClose}
            className="btn-dolly-primary mt-6 flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-extrabold shadow-[0_14px_34px_-8px_rgba(255,46,136,0.85)]"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
            <span>{backBtnLabel}</span>
          </button>

          <p className="mt-3 text-[11px] text-[#a58f9c]">
            {isThaiUi
              ? `กำลังกลับหน้าหลักอัตโนมัติใน ${autoExitSeconds} วินาที...`
              : `Returning automatically in ${autoExitSeconds}s...`}
          </p>
        </div>
      </div>
    );
  }

  const statusText =
    connectionHealth === "reconnecting"
      ? isThaiUi
        ? "สัญญาณไม่นิ่ง กำลังต่อใหม่อัตโนมัติ..."
        : "Reconnecting automatically..."
      : callState === "active" && remoteConnected
        ? `${ui.callConnected} · ${formatDuration(callSeconds)}`
        : callState === "ringing"
          ? role === "dolly"
            ? ui.callRingingFan
            : queueInfo.dollyBusy
              ? isThaiUi
                ? `กำลังรอสาย (คิว #${Math.max(1, queueInfo.queuePosition)}) · ${formatDuration(waitSeconds)}`
                : `Waiting in queue (#${Math.max(1, queueInfo.queuePosition)}) · ${formatDuration(waitSeconds)}`
              : `${ui.callRingingDolly} · ${formatDuration(waitSeconds)}`
          : cameraReady
            ? ui.callConnecting
            : ui.callCameraOpening;

  const isLocalMain = !remoteConnected || swapPip;
  const visibleCaptions = subtitles.slice(-3);

  const enginePillLabel =
    engineStatus === "loading"
      ? isThaiUi
        ? `กำลังเตรียมระบบแปลเสียง...${engineProgress > 5 ? ` ${engineProgress}%` : ""}`
        : `Loading voice engine...${engineProgress > 5 ? ` ${engineProgress}%` : ""}`
      : isThaiUi
        ? "แปลเสียงอัตโนมัติ"
        : "Auto-Translating...";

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

        {/* Local Camera Layer (GPU WebGL 17-Tap Bilateral Skin-Smooth True 9:16 Feed) */}
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          onClick={() => {
            if (remoteConnected && !swapPip) setSwapPip(true);
          }}
          style={{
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

        {/* Clean Top Call Header (Peer Name + Live Status + Beauty Toggle + Language Pair) */}
        <div className="absolute inset-x-4 top-4 z-30 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5 rounded-full border border-white/15 bg-black/50 px-3.5 py-2 backdrop-blur-md">
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                connectionHealth === "reconnecting"
                  ? "animate-ping bg-amber-400"
                  : remoteConnected
                    ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    : queueInfo.dollyBusy && role === "fan"
                      ? "animate-pulse bg-amber-400"
                      : "animate-pulse bg-[#ff4d94]"
              }`}
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white sm:text-sm">
                {peerDisplayName}
              </p>
              <p className="truncate text-[10px] font-medium text-white/75">
                {statusText}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Compact Live WebGL Beauty Filter Toggle (1-tap drawer for Dolly & fans) */}
            <button
              id="call-beauty-toggle-btn"
              type="button"
              onClick={() => setBeautyDrawerOpen((o) => !o)}
              aria-label="Beauty filter settings"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-bold backdrop-blur-md transition-colors ${
                beautyDrawerOpen || beautySettings.enabled
                  ? "border-[#ff4d94]/60 bg-[#ff2e88]/30 text-[#ffe3f0]"
                  : "border-white/20 bg-black/55 text-white/80"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#ff7bb6]" />
              {role === "dolly" && <span>หน้าเนียน</span>}
            </button>

            {/* Language Translation Pair Pill */}
            <div className="rounded-full border border-[#ffb6d9]/30 bg-black/55 px-2.5 py-1.5 text-[11px] font-bold text-[#ffd6e9] backdrop-blur-md">
              {isSameLang
                ? `${speakerLang.toUpperCase()} CC`
                : `${speakerLang.toUpperCase()} ↔ ${targetLang.toUpperCase()}`}
            </div>
          </div>
        </div>

        {/* Continuous Multi-Caller Queue Waiting Banner (Fan stays ringing seamlessly even if Dolly is busy!) */}
        {role === "fan" && callState === "ringing" && !mediaIssue && (
          <div className="pointer-events-none absolute inset-x-4 top-20 z-30 flex justify-center">
            <div
              id="call-waiting-queue-card"
              className={`w-full max-w-sm rounded-[24px] border px-4 py-3 text-center backdrop-blur-xl ${
                queueInfo.dollyBusy
                  ? "border-amber-400/55 bg-[#1c1310]/85 text-amber-100 shadow-[0_14px_38px_-10px_rgba(245,158,11,0.45)]"
                  : queueInfo.callAvailability === "offline"
                    ? "border-white/20 bg-[#14101c]/85 text-[#e6d5df]"
                    : "border-[#ff4d94]/45 bg-[#190f1d]/82 text-[#ffe5f1] shadow-[0_14px_38px_-10px_rgba(255,46,136,0.4)]"
              }`}
            >
              <div className="flex items-center justify-center gap-2 text-xs font-extrabold">
                <Clock className="h-4 w-4 shrink-0 animate-pulse" />
                <span>
                  {queueInfo.dollyBusy
                    ? isThaiUi
                      ? `ดอลลี่กำลังคุยสายอื่นอยู่ — กำลังรอสาย (คิวที่ #${Math.max(1, queueInfo.queuePosition)})`
                      : `Dolly is on another 1-on-1 call — Queue #${Math.max(1, queueInfo.queuePosition)}`
                    : queueInfo.callAvailability === "offline"
                      ? isThaiUi
                        ? `ตอนนี้ดอลลี่พักผ่อนอยู่ — รออยู่ในคิว #${Math.max(1, queueInfo.queuePosition)}`
                        : `Dolly is resting right now — In queue #${Math.max(1, queueInfo.queuePosition)}`
                      : isThaiUi
                        ? `กำลังเรียกหาดอลลี่... ${
                            queueInfo.queuePosition > 1
                              ? `(คิวที่ #${queueInfo.queuePosition})`
                              : ""
                          }`
                        : `Calling VJ Dolly... ${
                            queueInfo.queuePosition > 1
                              ? `(Queue #${queueInfo.queuePosition})`
                              : ""
                          }`}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed opacity-85">
                {queueInfo.dollyBusy
                  ? isThaiUi
                    ? "รอสายหน้านี้ต่อยาวๆ ได้เลยค่ะ เมื่อดอลลี่เลือกรับสายจะเชื่อมต่อทันที 💕"
                    : "Stay on this screen — you'll connect automatically as soon as Dolly picks you 💕"
                  : isThaiUi
                    ? `รอสายมาแล้ว ${formatDuration(waitSeconds)} • เปิดหน้านี้รอไว้ได้เลยค่ะ`
                    : `Waiting ${formatDuration(waitSeconds)} • Stay on this screen to connect live`}
              </p>
            </div>
          </div>
        )}

        {/* Illustrated Camera / Mic Permission Recovery Overlay */}
        {mediaIssue ? (
          <div className="absolute inset-x-4 top-20 z-50 flex justify-center">
            <div className="w-full max-w-sm">
              <MediaPermissionGuideCard
                issue={mediaIssue}
                onRetry={() => {
                  void (async () => {
                    const rawStream = await acquireMedia(facingMode);
                    if (!rawStream) return;
                    const outputStream = mountBeautyPipeline(rawStream);
                    bindLocalVideoElement(outputStream);
                    setCameraReady(true);
                    setStreamVersion((v) => v + 1);
                    if (autoConnect) {
                      hasAutoConnectedRef.current = true;
                      void connectLiveCall(outputStream);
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

        {/* Compact Live GPU WebGL Beauty Filter Drawer (17-Tap Bilateral Skin-Smooth + Before/After) */}
        {beautyDrawerOpen && (
          <div
            id="call-beauty-drawer"
            className="absolute inset-x-4 bottom-28 z-40 mx-auto max-w-md rounded-[26px] border border-[#ff4d94]/45 bg-[#120d19]/92 p-4 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.92)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#ff4d94]" />
                <span className="text-xs font-extrabold text-[#fff5f9]">
                  {isThaiUi
                    ? "ฟิลเตอร์หน้าใส เนียนกริบ (WebGL)"
                    : "HD Skin-Smooth Beauty Filter"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={() =>
                    applyBeautyUpdate({ compareRaw: true }, false)
                  }
                  onPointerUp={() =>
                    applyBeautyUpdate({ compareRaw: false }, false)
                  }
                  onPointerLeave={() =>
                    applyBeautyUpdate({ compareRaw: false }, false)
                  }
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition-colors ${
                    beautySettings.compareRaw
                      ? "border-amber-300 bg-amber-400/25 text-amber-100"
                      : "border-white/20 bg-white/10 text-white/85"
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  <span>{isThaiUi ? "ค้างเทียบสด" : "Hold Raw"}</span>
                </button>
                <button
                  type="button"
                  aria-label="Close beauty panel"
                  onClick={() => setBeautyDrawerOpen(false)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/80 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* 4 Quick Presets */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: "off", label: isThaiUi ? "ปิด" : "Off" },
                  { id: "natural", label: isThaiUi ? "ธรรมชาติ" : "Natural" },
                  { id: "smooth", label: isThaiUi ? "เนียนกริบ" : "Smooth" },
                  { id: "angel", label: isThaiUi ? "ออร่า ✨" : "Glow ✨" },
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
                    onClick={() =>
                      applyBeautyUpdate({ ...target, compareRaw: false }, true)
                    }
                    className={`rounded-xl border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                      isSelected
                        ? "border-[#ff4d94] bg-[#ff2e88]/35 text-white"
                        : "border-white/12 bg-white/5 text-white/75 hover:text-white"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* 3 Fine Sliders (Bilateral Skin Smooth / Brighten / Rosy Glow) */}
            <div className="mt-3.5 space-y-2.5 text-[11px] text-[#ffd6e9]">
              <label className="flex items-center gap-3">
                <span className="w-24 shrink-0 font-semibold">
                  {isThaiUi ? "✨ หน้าเนียน" : "✨ Smooth"}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={beautySettings.smooth}
                  onChange={(e) =>
                    applyBeautyUpdate(
                      { enabled: true, smooth: Number(e.target.value) },
                      true
                    )
                  }
                  className="h-1.5 flex-1 accent-[#ff4d94]"
                />
                <span className="w-8 text-right font-mono text-white/80">
                  {beautySettings.smooth}
                </span>
              </label>

              <label className="flex items-center gap-3">
                <span className="w-24 shrink-0 font-semibold">
                  {isThaiUi ? "💡 ผิวขาวใส" : "💡 Brighten"}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={beautySettings.brighten}
                  onChange={(e) =>
                    applyBeautyUpdate(
                      { enabled: true, brighten: Number(e.target.value) },
                      true
                    )
                  }
                  className="h-1.5 flex-1 accent-[#ff4d94]"
                />
                <span className="w-8 text-right font-mono text-white/80">
                  {beautySettings.brighten}
                </span>
              </label>

              <label className="flex items-center gap-3">
                <span className="w-24 shrink-0 font-semibold">
                  {isThaiUi ? "🌸 แก้มชมพู" : "🌸 Rosy"}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={beautySettings.rosy}
                  onChange={(e) =>
                    applyBeautyUpdate(
                      { enabled: true, rosy: Number(e.target.value) },
                      true
                    )
                  }
                  className="h-1.5 flex-1 accent-[#ff4d94]"
                />
                <span className="w-8 text-right font-mono text-white/80">
                  {beautySettings.rosy}
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Bottom Dock: Live 2-Way Auto-Translated Subtitles + Clean 4-Button Native Controls (ZERO Manual Typing Box!) */}
        <div
          className="absolute inset-x-0 bottom-0 z-30 flex flex-col gap-3 px-4 pt-2"
          style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
        >
          {/* Floating Two-Way Auto-Translation Status & Captions Box */}
          {!beautyDrawerOpen && (
            <div className="mx-auto w-full max-w-md space-y-2">
              {/* Subtle Clean Auto-Translation Status Pill */}
              <div className="flex items-center justify-center">
                <div
                  id="auto-translate-status-pill"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/65 px-3 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isTranslating
                        ? "animate-ping bg-[#ff4d94]"
                        : engineStatus === "loading"
                          ? "animate-pulse bg-amber-300"
                          : isVoiceActive
                            ? "animate-pulse bg-emerald-400"
                            : micOn
                              ? "bg-emerald-400"
                              : "bg-white/40"
                    }`}
                  />
                  <span>{enginePillLabel}</span>
                </div>
              </div>

              {/* High-Contrast Semi-Transparent Floating Subtitle Box */}
              {visibleCaptions.length > 0 && (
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
                </div>
              )}
            </div>
          )}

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
              id="call-end-btn"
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
