"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Cloud, Expand, Film, Heart, Play, RefreshCw, Sparkles } from "lucide-react";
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
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [loadedThumbs, setLoadedThumbs] = useState<Record<string, boolean>>({});

  const syncLatestDriveMoments = useCallback(async () => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ?? "";
    const isStaticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
    const publicDriveApiKey = process.env.NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY?.trim();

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
                    ? "Official Dance Reel • VJ Dolly 🎬"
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
      // Keep current gallery items seamlessly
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

  const getCaption = (item: GalleryMoment) => {
    if (item.captionKey) {
      return dict.gallery.captions[item.captionKey];
    }
    return item.caption ?? item.alt;
  };

  const getEditorialSpanClass = (idx: number) => {
    const pattern = idx % 6;
    switch (pattern) {
      case 0:
        return "md:col-span-5 md:row-span-2 aspect-[3/4] md:aspect-auto md:min-h-[500px]";
      case 1:
        return "md:col-span-7 md:row-span-2 aspect-[3/4] md:aspect-auto md:min-h-[500px]";
      case 2:
        return "md:col-span-4 aspect-[3/4] md:min-h-[360px]";
      case 3:
        return "md:col-span-4 aspect-[4/5] md:min-h-[360px]";
      case 4:
        return "md:col-span-4 aspect-[3/4] md:min-h-[360px]";
      default:
        return "md:col-span-12 aspect-[3/4] md:aspect-[16/9] md:min-h-[340px]";
    }
  };

  return (
    <section
      id="moments"
      className={`mx-auto w-full max-w-6xl px-4 sm:px-6 ${
        compactTop ? "mt-6" : "mt-16 sm:mt-24"
      }`}
    >
      {/* Editorial Section Header + Auto-Sync + Filter Bar */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.55 }}
        className="mb-8 flex flex-col gap-5 sm:mb-10 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold tracking-[0.26em] text-[#ff4d94] uppercase">
              {dict.gallery.eyebrow}
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/18 bg-[#ff4d94]/10 px-2.5 py-0.5 text-[10px] font-medium text-[#ffd6e9]">
              {moments.source === "google-drive" ? (
                <>
                  <Cloud className="h-3 w-3 text-[#ff4d94]" />
                  {onboarding.driveAutoSyncBadge}
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3 text-[#ff4d94]" />
                  {dict.gallery.curatedArchive}
                </>
              )}
            </span>
          </div>

          <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#fff5f9] sm:text-5xl">
            {dict.gallery.title}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#b6a3ae]">
            {dict.gallery.subtitle}
          </p>
        </div>

        {/* Filter + Live Drive Sync Button */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-end">
          <button
            id="gallery-filter-all"
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
              filter === "all"
                ? "border-[#ff4d94] bg-[#ff4d94] text-white shadow-[0_8px_24px_-8px_rgba(255,46,136,0.8)]"
                : "border-[#ffb6d9]/18 bg-[#15111c]/80 text-[#d4c1cc] hover:border-[#ff4d94]/45 hover:text-white"
            }`}
          >
            {dict.gallery.allFilter} ({moments.items.length})
          </button>

          <button
            id="gallery-filter-photos"
            type="button"
            onClick={() => setFilter("photos")}
            className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${
              filter === "photos"
                ? "border-[#ff4d94] bg-[#ff4d94] text-white"
                : "border-[#ffb6d9]/18 bg-[#15111c]/80 text-[#d4c1cc] hover:border-[#ff4d94]/45 hover:text-white"
            }`}
          >
            {ui.galleryPhotosFilter} ({photoCount})
          </button>

          <button
            id="gallery-filter-videos"
            type="button"
            onClick={() => setFilter("videos")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${
              filter === "videos"
                ? "border-[#ff4d94] bg-[#ff4d94] text-white"
                : "border-[#ffb6d9]/18 bg-[#15111c]/80 text-[#d4c1cc] hover:border-[#ff4d94]/45 hover:text-white"
            }`}
          >
            <Film className="h-3.5 w-3.5 text-[#ffb6d9]" />
            <span>
              {ui.galleryVideosFilter} ({videoCount})
            </span>
          </button>

          <button
            id="gallery-filter-loved"
            type="button"
            onClick={() => setFilter("loved")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
              filter === "loved"
                ? "border-[#ff4d94] bg-[#ff4d94] text-white shadow-[0_8px_24px_-8px_rgba(255,46,136,0.8)]"
                : "border-[#ffb6d9]/18 bg-[#15111c]/80 text-[#d4c1cc] hover:border-[#ff4d94]/45 hover:text-white"
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                lovedCount > 0 && filter !== "loved"
                  ? "fill-[#ff4d94] text-[#ff4d94]"
                  : ""
              }`}
            />
            <span>
              {dict.gallery.favoritesFilter} ({lovedCount})
            </span>
          </button>

          <button
            id="gallery-sync-drive-btn"
            type="button"
            disabled={isSyncing}
            onClick={() => void syncLatestDriveMoments()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb6d9]/18 bg-[#15111c]/80 px-3.5 py-2 text-xs font-medium text-[#ffd6e9] transition-all hover:border-[#ff4d94]/50 hover:text-white disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#ff4d94] ${
                isSyncing ? "animate-spin" : ""
              }`}
            />
            <span>
              {isSyncing ? onboarding.driveRefreshing : onboarding.driveRefreshBtn}
            </span>
          </button>
        </div>
      </motion.div>

      {/* Editorial Masonry / Bento Grid */}
      {visibleItems.length === 0 ? (
        <div className="glass-dolly flex flex-col items-center justify-center rounded-[28px] px-6 py-16 text-center">
          <Heart className="h-9 w-9 text-[#ff4d94]/70" />
          <p className="mt-4 max-w-sm text-sm text-[#cbb7c3]">
            {dict.gallery.emptyFavorites}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-12">
          {visibleItems.map((item, idx) => {
            const isLoved = Boolean(lovedIds[item.id]);
            const spanClass =
              visibleItems.length >= 4
                ? getEditorialSpanClass(idx)
                : "col-span-1 md:col-span-4 aspect-[3/4]";
            const fallbackPoster =
              PROFILE_CONFIG.fallbackMoments[
                idx % PROFILE_CONFIG.fallbackMoments.length
              ].src;
            const resolvedSrc = failedThumbs[item.id]
              ? fallbackPoster
              : item.src;

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.52,
                  delay: Math.min(idx * 0.06, 0.24),
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`group relative overflow-hidden rounded-[24px] border border-[#ffb6d9]/16 bg-[#131019] shadow-[0_20px_50px_-22px_rgba(0,0,0,0.85)] transition-all duration-300 hover:border-[#ff4d94]/55 hover:shadow-[0_24px_60px_-18px_rgba(255,46,136,0.34)] sm:rounded-[28px] ${spanClass}`}
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="relative block h-full w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d94]"
                >
                  {!loadedThumbs[item.id] && (
                    <div
                      aria-hidden="true"
                      className="dolly-skeleton absolute inset-0"
                    />
                  )}
                  <Image
                    src={resolvedSrc}
                    alt={item.alt}
                    fill
                    unoptimized={resolvedSrc.startsWith("/api/")}
                    sizes="(max-width: 768px) 48vw, (max-width: 1200px) 42vw, 560px"
                    className={`object-cover transition-all duration-700 ease-out group-hover:scale-[1.045] ${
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

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090d]/88 via-[#09090d]/15 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95" />

                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-[#ffd6e9]/22 bg-[#09090d]/60 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-[#ffd6e9] uppercase backdrop-blur-md">
                    {item.mediaType === "video" && (
                      <Film className="h-3 w-3 text-[#ff4d94]" />
                    )}
                    {item.tag}
                  </span>

                  {item.mediaType === "video" && (
                    <span className="pointer-events-none absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#ffd6e9]/50 bg-[#ff4d94]/80 text-white shadow-[0_0_32px_rgba(255,46,136,0.85)] backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                      <Play className="ml-0.5 h-6 w-6 fill-white" />
                    </span>
                  )}

                  <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 sm:inset-x-4 sm:bottom-4">
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-xs font-medium leading-snug text-[#fff5f9] sm:text-sm">
                        {getCaption(item)}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#cbb6c2]">
                        {item.capturedAt}
                      </p>
                    </div>

                    <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ffd6e9]/25 bg-[#09090d]/55 text-[#fff5f9] opacity-0 backdrop-blur-md transition-all duration-300 group-hover:opacity-100 sm:flex">
                      <Expand className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>

                <motion.button
                  id={`love-moment-${item.id}`}
                  type="button"
                  whileTap={{ scale: 0.82 }}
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
                  className={`absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all ${
                    isLoved
                      ? "border-[#ff4d94] bg-[#ff4d94]/30 text-[#ff4d94] shadow-[0_0_20px_rgba(255,46,136,0.6)]"
                      : "border-[#ffd6e9]/24 bg-[#09090d]/55 text-[#fff5f9]/85 hover:border-[#ff4d94]/60 hover:bg-[#ff4d94]/20 hover:text-[#ffb6d9]"
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 transition-transform ${
                      isLoved ? "scale-110 fill-[#ff4d94] text-[#ff4d94]" : ""
                    }`}
                  />
                </motion.button>
              </motion.article>
            );
          })}
        </div>
      )}

      <LightboxModal
        items={visibleItems}
        activeIndex={activeIndex}
        lovedIds={lovedIds}
        onClose={() => setActiveIndex(null)}
        onChangeIndex={setActiveIndex}
        onToggleLove={toggleLove}
      />
    </section>
  );
}
