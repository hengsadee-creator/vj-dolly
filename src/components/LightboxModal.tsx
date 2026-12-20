"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, Heart, X } from "lucide-react";
import { PROFILE_CONFIG } from "@/config/profile";
import { useLanguage } from "@/i18n/LanguageContext";
import type { GalleryMoment } from "@/lib/drive";

interface LightboxModalProps {
  items: GalleryMoment[];
  activeIndex: number | null;
  lovedIds: Record<string, boolean>;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onToggleLove: (id: string) => void;
}

export function LightboxModal({
  items,
  activeIndex,
  lovedIds,
  onClose,
  onChangeIndex,
  onToggleLove,
}: LightboxModalProps) {
  const { dict } = useLanguage();
  const [failedLightboxIds, setFailedLightboxIds] = useState<Record<string, boolean>>({});
  const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
  const activeItem = isOpen ? items[activeIndex] : null;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === "ArrowLeft") {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, isOpen, items.length, onChangeIndex, onClose]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (activeIndex === null || items.length <= 1) return;
    const swipeThreshold = 60;
    if (info.offset.x < -swipeThreshold || info.velocity.x < -450) {
      onChangeIndex((activeIndex + 1) % items.length);
    } else if (info.offset.x > swipeThreshold || info.velocity.x > 450) {
      onChangeIndex((activeIndex - 1 + items.length) % items.length);
    }
  };

  const getCaption = (item: GalleryMoment) => {
    if (item.captionKey) {
      return dict.gallery.captions[item.captionKey];
    }
    return item.caption ?? item.alt;
  };

  return (
    <AnimatePresence>
      {isOpen && activeItem && activeIndex !== null && (
        <motion.div
          id="moments-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={getCaption(activeItem)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#07060a]/94 p-4 backdrop-blur-2xl sm:p-6"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-4xl items-center justify-between gap-4"
          >
            <span className="tabular-nums rounded-full border border-[#ffb6d9]/20 bg-[#17121e]/80 px-3.5 py-1.5 text-xs font-medium text-[#ffd6e9]">
              {activeIndex + 1} / {items.length}
              {activeItem.mediaType === "video" ? " • 🎬 Video" : ""}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleLove(activeItem.id)}
                aria-label={
                  lovedIds[activeItem.id]
                    ? dict.gallery.lovedTooltip
                    : dict.gallery.loveTooltip
                }
                className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  lovedIds[activeItem.id]
                    ? "border-[#ff4d94] bg-[#ff4d94]/25 text-[#ffd6e9]"
                    : "border-[#ffb6d9]/20 bg-[#17121e]/80 text-[#d4c1cc] hover:border-[#ff4d94]/50 hover:text-white"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    lovedIds[activeItem.id]
                      ? "fill-[#ff4d94] text-[#ff4d94]"
                      : ""
                  }`}
                />
                <span>
                  {lovedIds[activeItem.id] ? "Loved" : dict.gallery.loveTooltip}
                </span>
              </button>

              <button
                id="lightbox-close-btn"
                type="button"
                onClick={onClose}
                aria-label={dict.gallery.closeLabel}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#17121e]/85 text-[#fff5f9] transition-colors hover:border-[#ff4d94]/60 hover:bg-[#ff4d94]/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Swipeable Photo or 9:16 Video Player Stage */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative my-3 flex w-full max-w-4xl flex-1 items-center justify-center"
          >
            {items.length > 1 && (
              <button
                type="button"
                aria-label="Previous item"
                onClick={() =>
                  onChangeIndex((activeIndex - 1 + items.length) % items.length)
                }
                className="absolute left-0 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#14101a]/80 text-[#fff5f9] backdrop-blur-md transition-all hover:border-[#ff4d94]/60 hover:bg-[#ff4d94]/20 sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {activeItem.mediaType === "video" &&
            (activeItem.videoSrc || activeItem.embedUrl) ? (
              <div className="relative aspect-[9/16] h-[72vh] max-w-[92vw] overflow-hidden rounded-[28px] border border-[#ff4d94]/40 bg-black shadow-[0_30px_90px_-20px_rgba(255,46,136,0.45)] sm:h-[78vh]">
                {activeItem.videoSrc ? (
                  <video
                    key={activeItem.id}
                    src={activeItem.videoSrc}
                    poster={activeItem.src}
                    controls
                    autoPlay
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <iframe
                    src={activeItem.embedUrl}
                    title={activeItem.alt}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                )}
              </div>
            ) : (
              <motion.div
                key={activeItem.id}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.22}
                onDragEnd={handleDragEnd}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.24 }}
                className="relative flex h-[68vh] w-full max-w-xl cursor-grab items-center justify-center overflow-hidden rounded-[28px] border border-[#ffb6d9]/22 bg-[#110e16] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)] active:cursor-grabbing sm:h-[76vh]"
              >
                <Image
                  src={
                    failedLightboxIds[activeItem.id]
                      ? PROFILE_CONFIG.heroAssets.primaryPortrait
                      : activeItem.src
                  }
                  alt={activeItem.alt}
                  fill
                  unoptimized={
                    !failedLightboxIds[activeItem.id] &&
                    activeItem.src.startsWith("/api/")
                  }
                  sizes="(max-width: 768px) 94vw, 640px"
                  className="object-contain select-none"
                  draggable={false}
                  priority
                  onError={() => {
                    if (!failedLightboxIds[activeItem.id]) {
                      setFailedLightboxIds((prev) => ({
                        ...prev,
                        [activeItem.id]: true,
                      }));
                    }
                  }}
                />
              </motion.div>
            )}

            {items.length > 1 && (
              <button
                type="button"
                aria-label="Next item"
                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                className="absolute right-0 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-[#ffb6d9]/22 bg-[#14101a]/80 text-[#fff5f9] backdrop-blur-md transition-all hover:border-[#ff4d94]/60 hover:bg-[#ff4d94]/20 sm:flex"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Caption & Swipe Hint */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-xl flex-col items-center text-center"
          >
            <p className="text-sm font-medium text-[#fff5f9] sm:text-base">
              {getCaption(activeItem)}
            </p>
            <p className="mt-1 text-[11px] text-[#9f8a96]">
              {activeItem.tag} • {activeItem.capturedAt} •{" "}
              {dict.gallery.lightboxSwipeHint}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
