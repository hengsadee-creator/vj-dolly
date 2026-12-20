"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  DEFAULT_DOLLY_TRACKS,
  DOLLY_FLOW_MUSIC_URL,
  DOLLY_MUSIC_STATE_EVENT,
  DOLLY_MUSIC_TOGGLE_EVENT,
  type DollyAudioTrack,
} from "@/lib/audio";

const TRACK_INDEX_KEY = "vj_dolly_music_track_v1";

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function DollyMusicPlayer({ hidden }: { hidden: boolean }) {
  const { lang } = useLanguage();
  const isThai = lang === "th";

  const [tracks, setTracks] = useState<DollyAudioTrack[]>(DEFAULT_DOLLY_TRACKS);
  const [flowMusicUrl, setFlowMusicUrl] = useState<string>(DOLLY_FLOW_MUSIC_URL);
  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    try {
      const saved = Number(window.localStorage.getItem(TRACK_INDEX_KEY));
      if (Number.isInteger(saved) && saved >= 0) return saved;
    } catch {
      // Ignore storage error
    }
    return 0;
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorNote, setErrorNote] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldPlayAfterLoadRef = useRef(false);

  const safeIndex = tracks.length > 0 ? currentIndex % tracks.length : 0;
  const activeTrack = tracks[safeIndex] ?? DEFAULT_DOLLY_TRACKS[0];

  // Fetch live Google Drive audio tracks (auto-detects mp3/m4a/wav dropped in Dolly Drive folder)
  useEffect(() => {
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    if (isStaticExport && !apiBase) return;

    let active = true;
    void fetch(`${apiBase}/api/drive-audio`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: { tracks?: DollyAudioTrack[]; flowMusicUrl?: string } | null
        ) => {
          if (!active || !data) return;
          if (Array.isArray(data.tracks) && data.tracks.length > 0) {
            setTracks(data.tracks);
          }
          if (data.flowMusicUrl) {
            setFlowMusicUrl(data.flowMusicUrl);
          }
        }
      )
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Broadcast playback state so Hero CTA stays in sync
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent(DOLLY_MUSIC_STATE_EVENT, {
        detail: { isPlaying, trackTitle: activeTrack.title },
      })
    );
  }, [activeTrack.title, isPlaying]);

  // Pause automatically when entering /call, /chat, /vj-app, /admin
  useEffect(() => {
    if (hidden && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
  }, [hidden]);

  const playCurrent = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setErrorNote(null);
    try {
      audio.muted = isMuted;
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setErrorNote(
        isThai ? "แตะปุ่มเล่นอีกครั้งเพื่อเปิดเสียง" : "Tap play again to enable audio"
      );
    }
  }, [isMuted, isThai]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      setIsPlaying(false);
    } else {
      void playCurrent();
    }
  }, [playCurrent]);

  const selectTrack = useCallback(
    (index: number, autoStart = true) => {
      const normalized =
        ((index % tracks.length) + tracks.length) % tracks.length;
      setCurrentIndex(normalized);
      setCurrentTime(0);
      setDuration(0);
      setErrorNote(null);
      try {
        window.localStorage.setItem(TRACK_INDEX_KEY, String(normalized));
      } catch {
        // Ignore
      }
      shouldPlayAfterLoadRef.current = autoStart;
    },
    [tracks.length]
  );

  const handleNext = useCallback(() => {
    selectTrack(safeIndex + 1, true);
  }, [safeIndex, selectTrack]);

  const handlePrev = useCallback(() => {
    selectTrack(safeIndex - 1, true);
  }, [safeIndex, selectTrack]);

  // Trigger playback whenever active track src changes after explicit selection/auto-advance
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.load();
    if (shouldPlayAfterLoadRef.current) {
      shouldPlayAfterLoadRef.current = false;
      void audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [activeTrack.src]);

  // Listen for Hero "Play Dolly's Music" button trigger
  useEffect(() => {
    const onGlobalToggle = () => {
      setIsExpanded(true);
      togglePlay();
    };
    window.addEventListener(DOLLY_MUSIC_TOGGLE_EVENT, onGlobalToggle);
    return () => {
      window.removeEventListener(DOLLY_MUSIC_TOGGLE_EVENT, onGlobalToggle);
    };
  }, [togglePlay]);

  // Lock-screen & Bluetooth controls via Media Session API
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeTrack.title,
        artist: activeTrack.artist,
        album: "VJ Dolly Official Playlist",
        artwork: [
          {
            src: activeTrack.cover,
            sizes: "512x512",
            type: "image/jpeg",
          },
        ],
      });
      navigator.mediaSession.setActionHandler("play", () => {
        void playCurrent();
      });
      navigator.mediaSession.setActionHandler("pause", () => {
        audioRef.current?.pause();
        setIsPlaying(false);
      });
      navigator.mediaSession.setActionHandler("nexttrack", handleNext);
      navigator.mediaSession.setActionHandler("previoustrack", handlePrev);
    } catch {
      // Unsupported mediaSession browser
    }
  }, [activeTrack, handleNext, handlePrev, playCurrent]);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (audioRef.current) {
      audioRef.current.muted = next;
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <>
      <audio
        ref={audioRef}
        src={activeTrack.src}
        preload="none"
        playsInline
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => selectTrack(safeIndex + 1, true)}
        onError={() => {
          setIsPlaying(false);
          setErrorNote(
            isThai ? "กำลังสลับเพลงถัดไป..." : "Switching to next track..."
          );
          if (tracks.length > 1) {
            selectTrack(safeIndex + 1, false);
          }
        }}
      />

      {!hidden && (
        <div
          id="dolly-music-player-root"
          className="fixed bottom-22 left-3 z-40 max-w-[calc(100vw-1.5rem)] md:bottom-6 md:left-6"
        >
          <AnimatePresence mode="wait">
            {isExpanded ? (
              <motion.div
                key="music-expanded"
                id="dolly-music-deck"
                initial={{ opacity: 0, y: 18, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.94 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="w-[312px] overflow-hidden rounded-[28px] border border-[#ff4d94]/50 bg-[#120d19]/96 p-4 shadow-[0_24px_65px_-12px_rgba(255,46,136,0.68),inset_0_1px_0_rgba(255,214,233,0.16)] backdrop-blur-2xl sm:w-[336px]"
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#ff4d94]/22 text-[#ff7bb6]">
                      <Music2 className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-[11px] font-bold tracking-[0.16em] text-[#ffd6e9] uppercase">
                      {isThai ? "เพลงประจำตัวดอลลี่" : "Dolly's Playlist"}
                    </span>
                    <span className="rounded-full bg-[#ff4d94]/20 px-2 py-0.5 text-[10px] font-semibold text-[#ffb6d9]">
                      {safeIndex + 1}/{tracks.length}
                    </span>
                  </div>
                  <button
                    id="music-player-collapse-btn"
                    type="button"
                    aria-label={isThai ? "ย่อตัวเล่นเพลง" : "Minimize music player"}
                    onClick={() => setIsExpanded(false)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#ffb6d9]/20 bg-[#1a1324] text-[#d9c7d2] transition-colors hover:border-[#ff4d94] hover:text-white"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>

                {/* Spinning Disc + Active Track Info */}
                <div className="mt-3.5 flex items-center gap-3.5">
                  <div
                    className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#ff4d94]/70 shadow-[0_0_24px_rgba(255,46,136,0.55)] ${
                      isPlaying ? "dolly-spin-slow" : ""
                    }`}
                  >
                    <Image
                      src={activeTrack.cover}
                      alt={activeTrack.title}
                      fill
                      sizes="56px"
                      className="object-cover object-top"
                    />
                    <span className="absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60 bg-[#0d0912]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#fff5f9]">
                      {activeTrack.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#cbb6c2]">
                      {activeTrack.artist}
                    </p>
                    {isPlaying && (
                      <div className="mt-1.5 flex items-end gap-0.5" aria-hidden="true">
                        <span className="dolly-eq-bar h-2.5 w-1 rounded-full bg-[#ff4d94]" />
                        <span className="dolly-eq-bar-2 h-3.5 w-1 rounded-full bg-[#ffb6d9]" />
                        <span className="dolly-eq-bar-3 h-2 w-1 rounded-full bg-[#ff2e88]" />
                        <span className="dolly-eq-bar h-3 w-1 rounded-full bg-[#ffd6e9]" />
                        <span className="ml-1.5 text-[10px] font-semibold text-[#ff8dbd]">
                          {isThai ? "กำลังเล่น..." : "Now Playing"}
                        </span>
                      </div>
                    )}
                    {errorNote && (
                      <p className="mt-1 text-[10px] text-amber-300">{errorNote}</p>
                    )}
                  </div>
                </div>

                {/* Scrubber */}
                <div className="mt-3.5">
                  <input
                    type="range"
                    min={0}
                    max={duration || 1}
                    step={0.5}
                    value={Math.min(currentTime, duration || 1)}
                    onChange={handleSeek}
                    aria-label="Seek audio position"
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#2a2034] accent-[#ff4d94]"
                    style={{
                      background: `linear-gradient(to right, #ff4d94 ${progressPct}%, rgba(255,182,217,0.18) ${progressPct}%)`,
                    }}
                  />
                  <div className="tabular-nums mt-1 flex justify-between text-[10px] text-[#9f8a96]">
                    <span>{formatClock(currentTime)}</span>
                    <span>{formatClock(duration)}</span>
                  </div>
                </div>

                {/* Main Controls */}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label={isMuted ? "Unmute" : "Mute"}
                    onClick={toggleMute}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffb6d9]/18 bg-[#1a1324] text-[#d9c7d2] transition-colors hover:border-[#ff4d94] hover:text-white"
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4 text-[#ff7bb6]" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>

                  <div className="flex items-center gap-2.5">
                    <button
                      id="music-prev-btn"
                      type="button"
                      aria-label={isThai ? "เพลงก่อนหน้า" : "Previous track"}
                      onClick={handlePrev}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffb6d9]/20 bg-[#1a1324] text-[#ffd6e9] transition-colors hover:border-[#ff4d94] hover:text-white"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>

                    <button
                      id="music-play-pause-btn"
                      type="button"
                      aria-label={isPlaying ? "Pause" : "Play"}
                      onClick={togglePlay}
                      className="btn-dolly-primary flex h-11 w-11 items-center justify-center rounded-full shadow-[0_8px_24px_-4px_rgba(255,46,136,0.85)]"
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5 fill-white text-white" />
                      ) : (
                        <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
                      )}
                    </button>

                    <button
                      id="music-next-btn"
                      type="button"
                      aria-label={isThai ? "เพลงถัดไป" : "Next track"}
                      onClick={handleNext}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffb6d9]/20 bg-[#1a1324] text-[#ffd6e9] transition-colors hover:border-[#ff4d94] hover:text-white"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="w-9" />
                </div>

                {/* Track Selector List */}
                <div className="mt-3.5 max-h-28 space-y-1.5 overflow-y-auto pr-0.5">
                  {tracks.map((track, idx) => {
                    const selected = idx === safeIndex;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => selectTrack(idx, true)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition-all ${
                          selected
                            ? "border-[#ff4d94]/60 bg-[#ff4d94]/18 text-[#fff5f9]"
                            : "border-[#ffb6d9]/12 bg-[#16101f]/80 text-[#cbb6c2] hover:border-[#ff4d94]/35 hover:text-white"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-[10px] text-[#ff8dbd]">
                            0{idx + 1}
                          </span>
                          <span className="truncate font-medium">
                            {track.title}
                          </span>
                        </span>
                        {selected && isPlaying ? (
                          <span className="text-[10px] font-bold text-[#ff7bb6]">
                            ● LIVE
                          </span>
                        ) : (
                          <Play className="h-3 w-3 shrink-0 opacity-70" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Official Flow Music Single Link */}
                <a
                  id="music-flowmusic-link"
                  href={flowMusicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#ffb6d9]/25 bg-gradient-to-r from-[#ff4d94]/22 via-[#a855f7]/20 to-[#ff4d94]/22 px-3.5 py-2 text-[11px] font-bold text-[#ffe2f0] transition-all hover:border-[#ff4d94] hover:text-white"
                >
                  <span>
                    {isThai
                      ? "🎧 ฟังเพลงเต็ม Dolly บน Flow Music"
                      : "🎧 Listen to Dolly's Single on Flow Music"}
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </motion.div>
            ) : (
              <motion.div
                key="music-pill"
                initial={{ opacity: 0, y: 12, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.92 }}
                className="glass-dolly-pill flex items-center gap-2 rounded-full border border-[#ff4d94]/45 py-1.5 pr-2 pl-1.5 shadow-[0_14px_38px_-8px_rgba(255,46,136,0.58)]"
              >
                <button
                  id="music-pill-play-btn"
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause music" : "Play Dolly's music"}
                  className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#ff4d94]/70"
                >
                  <Image
                    src={activeTrack.cover}
                    alt={activeTrack.title}
                    fill
                    sizes="36px"
                    className={`object-cover object-top ${
                      isPlaying ? "dolly-spin-slow" : ""
                    }`}
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-white" />
                    ) : (
                      <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />
                    )}
                  </span>
                </button>

                <button
                  id="music-pill-expand-btn"
                  type="button"
                  onClick={() => setIsExpanded(true)}
                  className="flex max-w-[148px] items-center gap-2 pr-1 text-left sm:max-w-[185px]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-[#fff5f9]">
                      {isPlaying
                        ? activeTrack.title
                        : isThai
                          ? "🎵 เปิดเพลงดอลลี่"
                          : "🎵 Play Dolly's Music"}
                    </p>
                    <p className="truncate text-[10px] text-[#ffb6d9]">
                      {isPlaying
                        ? isThai
                          ? "กำลังเล่น • แตะเพื่อเปลี่ยนเพลง"
                          : "Playing • Tap playlist"
                        : isThai
                          ? `${tracks.length} เพลงพร้อมฟัง`
                          : `${tracks.length} tracks ready`}
                    </p>
                  </div>
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#ffb6d9]" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}
