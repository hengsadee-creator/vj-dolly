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
  RefreshCw,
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
  const [isSyncingTracks, setIsSyncingTracks] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorNote, setErrorNote] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldPlayAfterLoadRef = useRef(false);

  const safeIndex = tracks.length > 0 ? currentIndex % tracks.length : 0;
  const activeTrack = tracks[safeIndex] ?? DEFAULT_DOLLY_TRACKS[0];

  const handleManualSyncTracks = useCallback(async () => {
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    if (isStaticExport && !apiBase) return;

    setIsSyncingTracks(true);
    try {
      const res = await fetch(`${apiBase}/api/drive-audio?refresh=1`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        tracks?: DollyAudioTrack[];
        flowMusicUrl?: string;
      };
      if (Array.isArray(data.tracks) && data.tracks.length > 0) {
        setTracks(data.tracks);
      }
      if (data.flowMusicUrl) {
        setFlowMusicUrl(data.flowMusicUrl);
      }
    } catch {
      // Keep current tracks
    } finally {
      setIsSyncingTracks(false);
    }
  }, []);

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

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent(DOLLY_MUSIC_STATE_EVENT, {
        detail: { isPlaying, trackTitle: activeTrack.title },
      })
    );
  }, [activeTrack.title, isPlaying]);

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
        isThai ? "แตะเล่นอีกครั้งเพื่อเปิดเสียง" : "Tap play again to enable audio"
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
          { src: activeTrack.cover, sizes: "512x512", type: "image/jpeg" },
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
      // Unsupported
    }
  }, [activeTrack, handleNext, handlePrev, playCurrent]);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) audioRef.current.currentTime = val;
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
          if (tracks.length > 1) selectTrack(safeIndex + 1, false);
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
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.96 }}
                transition={{ duration: 0.2 }}
                className="w-[310px] overflow-hidden rounded-[24px] border border-white/14 bg-[#110f15]/98 p-4 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.92)] backdrop-blur-2xl sm:w-[332px]"
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Music2 className="h-3.5 w-3.5 text-[#d9a679]" />
                    <span className="text-[11px] font-semibold tracking-[0.18em] text-[#e7dde2] uppercase">
                      {isThai ? "เพลย์ลิสต์ดอลลี่" : "Dolly Playlist"}
                    </span>
                    <span className="text-[11px] text-[#9b8f96]">
                      {safeIndex + 1}/{tracks.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      id="music-sync-drive-btn"
                      type="button"
                      disabled={isSyncingTracks}
                      onClick={() => void handleManualSyncTracks()}
                      aria-label={isThai ? "รีเฟรชเพลงจาก Drive" : "Refresh Drive tracks"}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#d9a679] transition-colors hover:border-white/25 hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isSyncingTracks ? "animate-spin" : ""}`}
                      />
                    </button>
                    <button
                      id="music-player-collapse-btn"
                      type="button"
                      aria-label={isThai ? "ย่อตัวเล่นเพลง" : "Minimize"}
                      onClick={() => setIsExpanded(false)}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#c7bcc2] transition-colors hover:border-white/25 hover:text-white"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Track Info */}
                <div className="mt-3.5 flex items-center gap-3.5">
                  <div
                    className={`relative h-13 w-13 shrink-0 overflow-hidden rounded-full border border-white/20 ${
                      isPlaying ? "dolly-spin-slow" : ""
                    }`}
                  >
                    <Image
                      src={activeTrack.cover}
                      alt={activeTrack.title}
                      fill
                      sizes="52px"
                      className="object-cover object-top"
                    />
                    <span className="absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#110f15]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#faf6f8]">
                      {activeTrack.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#9b8f96]">
                      {activeTrack.artist}
                    </p>
                    {isPlaying && (
                      <div className="mt-1.5 flex items-end gap-0.5" aria-hidden="true">
                        <span className="dolly-eq-bar h-2 w-0.5 rounded-full bg-[#e85d8a]" />
                        <span className="dolly-eq-bar-2 h-3 w-0.5 rounded-full bg-[#d9a679]" />
                        <span className="dolly-eq-bar-3 h-2 w-0.5 rounded-full bg-[#e85d8a]" />
                        <span className="ml-1.5 text-[10px] font-medium text-[#d9a679]">
                          {isThai ? "กำลังเล่น" : "Playing"}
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
                    className="h-1 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#e85d8a]"
                    style={{
                      background: `linear-gradient(to right, #e85d8a ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
                    }}
                  />
                  <div className="tabular-nums mt-1 flex justify-between text-[10px] text-[#8f838a]">
                    <span>{formatClock(currentTime)}</span>
                    <span>{formatClock(duration)}</span>
                  </div>
                </div>

                {/* Controls */}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label={isMuted ? "Unmute" : "Mute"}
                    onClick={toggleMute}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#a699a1] transition-colors hover:text-white"
                  >
                    {isMuted ? (
                      <VolumeX className="h-4 w-4 text-[#e85d8a]" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      id="music-prev-btn"
                      type="button"
                      aria-label={isThai ? "เพลงก่อนหน้า" : "Previous track"}
                      onClick={handlePrev}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#e7dde2] transition-colors hover:bg-white/8"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>

                    <button
                      id="music-play-pause-btn"
                      type="button"
                      aria-label={isPlaying ? "Pause" : "Play"}
                      onClick={togglePlay}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#faf6f8] text-[#09080c] transition-transform hover:scale-105"
                    >
                      {isPlaying ? (
                        <Pause className="h-4.5 w-4.5 fill-current" />
                      ) : (
                        <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
                      )}
                    </button>

                    <button
                      id="music-next-btn"
                      type="button"
                      aria-label={isThai ? "เพลงถัดไป" : "Next track"}
                      onClick={handleNext}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#e7dde2] transition-colors hover:bg-white/8"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="w-8" />
                </div>

                {/* Track List */}
                <div className="mt-3.5 max-h-28 space-y-1 overflow-y-auto">
                  {tracks.map((track, idx) => {
                    const selected = idx === safeIndex;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => selectTrack(idx, true)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors ${
                          selected
                            ? "bg-white/10 text-[#faf6f8]"
                            : "text-[#a699a1] hover:bg-white/[0.04] hover:text-white"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-[10px] text-[#d9a679]">
                            0{idx + 1}
                          </span>
                          <span className="truncate font-medium">
                            {track.title}
                          </span>
                        </span>
                        {selected && isPlaying ? (
                          <span className="text-[10px] font-semibold text-[#e85d8a]">
                            LIVE
                          </span>
                        ) : (
                          <Play className="h-3 w-3 shrink-0 opacity-60" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Flow Music Link */}
                <a
                  id="music-flowmusic-link"
                  href={flowMusicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-[11px] font-semibold text-[#e7dde2] transition-colors hover:border-white/25 hover:text-white"
                >
                  <span>
                    {isThai
                      ? "ฟังเพลงเต็ม Dolly บน Flow Music"
                      : "Listen on Flow Music"}
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </motion.div>
            ) : (
              <motion.div
                key="music-pill"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="glass-dolly-pill flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5"
              >
                <button
                  id="music-pill-play-btn"
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause music" : "Play Dolly's music"}
                  className="relative flex h-8.5 w-8.5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20"
                >
                  <Image
                    src={activeTrack.cover}
                    alt={activeTrack.title}
                    fill
                    sizes="34px"
                    className={`object-cover object-top ${
                      isPlaying ? "dolly-spin-slow" : ""
                    }`}
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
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
                  className="flex max-w-[140px] items-center gap-1.5 text-left sm:max-w-[175px]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-[#faf6f8]">
                      {isPlaying
                        ? activeTrack.title
                        : isThai
                          ? "เพลงดอลลี่"
                          : "Dolly's Music"}
                    </p>
                    <p className="truncate text-[10px] text-[#9b8f96]">
                      {isPlaying
                        ? isThai
                          ? "กำลังเล่น"
                          : "Playing"
                        : `${tracks.length} ${isThai ? "เพลง" : "tracks"}`}
                    </p>
                  </div>
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#9b8f96]" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}
