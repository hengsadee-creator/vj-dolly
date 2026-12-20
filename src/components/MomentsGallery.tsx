"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Cloud,
  Expand,
  Film,
  Heart,
  Play,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import { getPortalUiCopy } from "@/i18n/portalCopy";
import type { DriveMomentsPayload, GalleryMoment } from "@/lib/drive";
import { LightboxModal } from "./LightboxModal";

const LOVED_STORAGE_KEY = "vj_dolly_loved_moments_v1";
const LOVED_EVENT = "vj-dolly-loved-change";

function subscribeLoved(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOVED_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOVED_EVENT, callback);
  };
}

function getLovedRawSnapshot(): string {
  try {
    return window.localStorage.getItem(LOVED_STORAGE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function getServerLovedRawSnapshot(): string {
  return "{}";
}

interface MomentsGalleryProps {
  initialMoments: DriveMomentsPayload;
  limit?: number;
  compactTop?: boolean;
}

export function MomentsGallery({
  initialMoments,
  limit,
  compactTop = false,
}: MomentsGalleryProps) {
  const { lang, dict, onboarding } = useLanguage();
  const ui = getPortalUiCopy(lang);
  const [moments, setMoments] = useState<DriveMomentsPayload>(initialMoments);
  const [isSyncing, setIsSyncing] = useState(false);
  const [filter, setFilter] = useState<"all" | "photos" | "videos" | "loved">(
    "all"
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [loadedThumbs, setLoadedThumbs] = useState<Record<string, boolean>>({});

  const syncLatestDriveMoments = useCallback(async () => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    const publicDriveApiKey =
      process.env.NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY?.trim();

    setIsSyncing(true);
    try {
      if (!isStaticExport || apiBase) {
        const res = await fetch(`${apiBase}/api/drive-images`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as DriveMomentsPayload;
          if (data.items?.length) {
            setMoments(data);
            return;
          }
        }
      }

      if (publicDriveApiKey) {
        const folderId = PROFILE_CONFIG.googleDrive.defaultFolderId;
        const query = `'${folderId}' in parents and (mimeType contains 'image/' or mimeType contains 'video/') and trashed = false`;
        const params = new URLSearchParams({
          q: query,
          fields:
            "files(id,name,mimeType,modifiedTime,thumbnailLink,imageMediaMetadata(width,height))",
          orderBy: "modifiedTime desc",
          pageSize: "50",
          key: publicDriveApiKey,
        });
        const driveRes = await fetch(
          `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
          { cache: "no-store" }
        );
        if (driveRes.ok) {
          const data = (await driveRes.json()) as {
            files?: Array<{
              id: string;
              name: string;
              mimeType?: string;
              modifiedTime?: string;
              thumbnailLink?: string;
              imageMediaMetadata?: { width?: number; height?: number };
            }>;
          };
          if (data.files && data.files.length > 0) {
            setMoments({
              source: "google-drive",
              folderId,
              updatedAt: new Date().toISOString(),
              items: data.files.map((f, idx) => {
                const isVid = Boolean(f.mimeType?.startsWith("video/"));
                return {
                  id: f.id,
                  src: isVid
                    ? f.thumbnailLink?.replace(/=s\d+$/, "=w900") ||
                      `https://lh3.googleusercontent.com/d/${encodeURIComponent(f.id)}=w900`
                    : `https://lh3.googleusercontent.com/d/${encodeURIComponent(f.id)}=w1400`,
                  embedUrl: isVid
                    ? `https://drive.google.com/file/d/${encodeURIComponent(f.id)}/preview`
                    : undefined,
                  mediaType: isVid ? "video" : "image",
                  mimeType: f.mimeType,
                  alt: `VJ Dolly — ${f.name}`,
                  caption: isVid
                    ? "Official Dance Reel • VJ Dolly"
                    : "Official Moment • VJ Dolly",
                  width: f.imageMediaMetadata?.width ?? 1080,
                  height: f.imageMediaMetadata?.height ?? (isVid ? 1920 : 1440),
                  focalPoint: "50% 25%",
                  tag: isVid
                    ? "Video Reel"
                    : idx % 3 === 0
                      ? "Stage"
                      : idx % 3 === 1
                        ? "Spotlight"
                        : "Backstage",
                  capturedAt: (f.modifiedTime ?? new Date().toISOString()).slice(
                    0,
                    10
                  ),
                  source: "google-drive",
                };
              }),
            });
          }
        }
      }
    } catch {
      // Keep current items cleanly
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    const hasAutoSyncSource =
      !isStaticExport ||
      Boolean(process.env.NEXT_PUBLIC_API_BASE_URL?.trim()) ||
      Boolean(process.env.NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY?.trim());

    if (!hasAutoSyncSource) return;

    const intervalId = window.setInterval(() => {
      void syncLatestDriveMoments();
    }, 90_000);

    const handleFocus = () => {
      void syncLatestDriveMoments();
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [syncLatestDriveMoments]);

  const lovedRaw = useSyncExternalStore(
    subscribeLoved,
    getLovedRawSnapshot,
    getServerLovedRawSnapshot
  );

  const lovedIds = useMemo<Record<string, boolean>>(() => {
    try {
      const parsed = JSON.parse(lovedRaw) as Record<string, boolean>;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }, [lovedRaw]);

  const toggleLove = (id: string) => {
    const next = { ...lovedIds, [id]: !lovedIds[id] };
    if (!next[id]) delete next[id];
    try {
      window.localStorage.setItem(LOVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write issues
    }
    window.dispatchEvent(new Event(LOVED_EVENT));
  };

  const lovedCount = useMemo(
    () => Object.values(lovedIds).filter(Boolean).length,
    [lovedIds]
  );

  const videoCount = useMemo(
    () => moments.items.filter((i) => i.mediaType === "video").length,
    [moments.items]
  );

  const photoCount = moments.items.length - videoCount;

  const visibleItems = useMemo(() => {
    const base =
      filter === "loved"
        ? moments.items.filter((item) => lovedIds[item.id])
        : filter === "videos"
          ? moments.items.filter((item) => item.mediaType === "video")
          : filter === "photos"
            ? moments.items.filter((item) => item.mediaType !== "video")
            : moments.items;
    return limit ? base.slice(0, limit) : base;
  }, [filter, limit, lovedIds, moments.items]);

  const handleSelectFilter = (
    nextFilter: "all" | "photos" | "videos" | "loved"
  ) => {
    setActiveId(null);
    setFilter(nextFilter);
  };

  const getCaption = (item: GalleryMoment) => {
    if (item.captionKey) {
      return dict.gallery.captions[item.captionKey];
    }
    return item.caption ?? item.alt;
  };

  return (
    <section
      id="moments"
      className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${
        compactTop ? "mt-6" : "mt-20 sm:mt-28"
      }`}
    >
      {/* Editorial Section Header + Filter Bar */}
      <div className="mb-8 flex flex-col gap-5 sm:mb-10 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#d9a679] uppercase">
              {dict.gallery.eyebrow}
            </p>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#9b8f96]">
              {moments.source === "google-drive" ? (
                <>
                  <Cloud className="h-3 w-3 text-[#d9a679]" />
                  {onboarding.driveAutoSyncBadge}
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3 text-[#d9a679]" />
                  {dict.gallery.curatedArchive}
                </>
              )}
            </span>
          </div>

          <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#faf6f8] sm:text-4xl">
            {dict.gallery.title}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#a89ca3]">
            {dict.gallery.subtitle}
          </p>
        </div>

        {/* Clean Segmented Filter Row */}
        <div className="flex flex-wrap items-center gap-1.5 self-start md:self-end">
          {(
            [
              {
                key: "all",
                id: "gallery-filter-all",
                label: `${dict.gallery.allFilter} (${moments.items.length})`,
              },
              {
                key: "photos",
                id: "gallery-filter-photos",
                label: `${ui.galleryPhotosFilter} (${photoCount})`,
              },
              {
                key: "videos",
                id: "gallery-filter-videos",
                label: `${ui.galleryVideosFilter} (${videoCount})`,
              },
              {
                key: "loved",
                id: "gallery-filter-loved",
                label: `${dict.gallery.favoritesFilter} (${lovedCount})`,
              },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                id={tab.id}
                type="button"
                onClick={() => handleSelectFilter(tab.key)}
                className={`rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#faf6f8] text-[#0b0a0e]"
                    : "border border-white/10 bg-white/[0.03] text-[#c7bcc2] hover:border-white/20 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}

          <button
            id="gallery-sync-drive-btn"
            type="button"
            disabled={isSyncing}
            onClick={() => void syncLatestDriveMoments()}
            aria-label={onboarding.driveRefreshBtn}
            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[#d9a679] transition-colors hover:border-white/25 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Uniform Clean Editorial Grid — Exact 1:1 Media Thumbnail Fidelity */}
      {visibleItems.length === 0 ? (
        <div className="editorial-card flex flex-col items-center justify-center rounded-[24px] px-6 py-16 text-center">
          <Heart className="h-8 w-8 text-[#a89ca3]" />
          <p className="mt-3 max-w-sm text-sm text-[#a89ca3]">
            {dict.gallery.emptyFavorites}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {visibleItems.map((item, idx) => {
            const isLoved = Boolean(lovedIds[item.id]);
            const isVideo = item.mediaType === "video";
            const thumbFailed = Boolean(failedThumbs[item.id]);

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.42,
                  delay: Math.min(idx * 0.05, 0.2),
                }}
                className="group relative aspect-[3/4] overflow-hidden rounded-[22px] border border-white/10 bg-[#121016] transition-all duration-300 hover:border-white/24"
              >
                <button
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  className="relative block h-full w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e85d8a]"
                >
                  {!loadedThumbs[item.id] && !thumbFailed && (
                    <div
                      aria-hidden="true"
                      className="dolly-skeleton absolute inset-0"
                    />
                  )}

                  {/* NEVER substitute an unrelated portrait photo if thumbnail fails! */}
                  {thumbFailed ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#17131e] to-[#0d0b11] p-4 text-center">
                      <Film className="h-7 w-7 text-[#d9a679]/75" />
                      <span className="text-[11px] font-medium text-[#c7bcc2]">
                        {isVideo ? "Tap to Play Reel" : "Official Moment"}
                      </span>
                    </div>
                  ) : (
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      unoptimized={item.src.startsWith("/api/")}
                      sizes="(max-width: 768px) 48vw, 280px"
                      className={`object-cover transition-all duration-700 ease-out group-hover:scale-[1.04] ${
                        loadedThumbs[item.id] ? "opacity-100" : "opacity-0"
                      }`}
                      style={{ objectPosition: item.focalPoint }}
                      onLoad={() => {
                        if (!loadedThumbs[item.id]) {
                          setLoadedThumbs((prev) => ({
                            ...prev,
                            [item.id]: true,
                          }));
                        }
                      }}
                      onError={() => {
                        if (!failedThumbs[item.id]) {
                          setFailedThumbs((prev) => ({
                            ...prev,
                            [item.id]: true,
                          }));
                        }
                        if (!loadedThumbs[item.id]) {
                          setLoadedThumbs((prev) => ({
                            ...prev,
                            [item.id]: true,
                          }));
                        }
                      }}
                    />
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-black/10 to-transparent" />

                  {isVideo && (
                    <>
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-md">
                        <Film className="h-3 w-3 text-[#e85d8a]" />
                        Video
                      </span>
                      <span className="pointer-events-none absolute top-1/2 left-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white backdrop-blur-md transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#e85d8a]">
                        <Play className="ml-0.5 h-5 w-5 fill-white" />
                      </span>
                    </>
                  )}

                  <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="line-clamp-1 text-xs font-medium text-[#faf6f8]">
                        {getCaption(item)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#b4a9af]">
                        {item.capturedAt}
                      </p>
                    </div>
                    <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100 sm:flex">
                      <Expand className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>

                <button
                  id={`love-moment-${item.id}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLove(item.id);
                  }}
                  aria-label={
                    isLoved
                      ? dict.gallery.lovedTooltip
                      : dict.gallery.loveTooltip
                  }
                  aria-pressed={isLoved}
                  className={`absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                    isLoved
                      ? "bg-[#e85d8a] text-white"
                      : "bg-black/45 text-white/80 hover:bg-black/75 hover:text-white"
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${isLoved ? "fill-white" : ""}`}
                  />
                </button>
              </motion.article>
            );
          })}
        </div>
      )}

      <LightboxModal
        items={visibleItems}
        activeId={activeId}
        lovedIds={lovedIds}
        onClose={() => setActiveId(null)}
        onSelectId={(nextId) => setActiveId(nextId)}
        onToggleLove={toggleLove}
      />
    </section>
  );
}
