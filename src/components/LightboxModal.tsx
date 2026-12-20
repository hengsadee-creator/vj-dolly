"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, Film, Heart, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import type { GalleryMoment } from "@/lib/drive";

interface LightboxModalProps {
  items: GalleryMoment[];
  activeId: string | null;
  lovedIds: Record<string, boolean>;
  onClose: () => void;
  onSelectId: (nextId: string) => void;
  onToggleLove: (id: string) => void;
}

export function LightboxModal({
  items,
  activeId,
  lovedIds,
  onClose,
  onSelectId,
  onToggleLove,
}: LightboxModalProps) {
  const { dict } = useLanguage();
  const [failedLightboxIds, setFailedLightboxIds] = useState<
    Record<string, boolean>
  >({});

  const activeIndex =
    activeId !== null ? items.findIndex((item) => item.id === activeId) : -1;
  const activeItem = activeIndex >= 0 ? items[activeIndex] : null;
  const isOpen = activeItem !== null;

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && items.length > 1) {
        const next = items[(activeIndex + 1) % items.length];
        if (next) onSelectId(next.id);
      }
      if (e.key === "ArrowLeft" && items.length > 1) {
        const prev = items[(activeIndex - 1 + items.length) % items.length];
        if (prev) onSelectId(prev.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, isOpen, items, onClose, onSelectId]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (activeIndex < 0 || items.length <= 1) return;
    const swipeThreshold = 60;
    if (info.offset.x < -swipeThreshold || info.velocity.x < -450) {
      const next = items[(activeIndex + 1) % items.length];
      if (next) onSelectId(next.id);
    } else if (info.offset.x > swipeThreshold || info.velocity.x > 450) {
      const prev = items[(activeIndex - 1 + items.length) % items.length];
      if (prev) onSelectId(prev.id);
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
      {isOpen && activeItem && activeIndex >= 0 && (
        <motion.div
          id="moments-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={getCaption(activeItem)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#07060a]/96 p-4 backdrop-blur-2xl sm:p-6"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-4xl items-center justify-between gap-4"
          >
            <span className="tabular-nums rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#f4eef1]">
              {activeIndex + 1} / {items.length}
              {activeItem.mediaType === "video" ? " • Video" : ""}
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
                    ? "border-[#e85d8a] bg-[#e85d8a]/20 text-white"
                    : "border-white/12 bg-white/[0.06] text-[#d7cdd2] hover:border-white/30 hover:text-white"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    lovedIds[activeItem.id]
                      ? "fill-[#e85d8a] text-[#e85d8a]"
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
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white transition-colors hover:bg-white/16"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Center Media Stage */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative my-3 flex w-full max-w-4xl flex-1 items-center justify-center"
          >
            {items.length > 1 && (
              <button
                type="button"
                aria-label="Previous item"
                onClick={() => {
                  const prev =
                    items[(activeIndex - 1 + items.length) % items.length];
                  if (prev) onSelectId(prev.id);
                }}
                className="absolute left-0 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/14 bg-black/60 text-white backdrop-blur-md transition-all hover:bg-white/15 sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {activeItem.mediaType === "video" &&
            (activeItem.videoSrc || activeItem.embedUrl) ? (
              <div className="relative aspect-[9/16] h-[72vh] max-w-[92vw] overflow-hidden rounded-[24px] border border-white/15 bg-black shadow-2xl sm:h-[78vh]">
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
                    key={activeItem.id}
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
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.2 }}
                className="relative flex h-[68vh] w-full max-w-xl cursor-grab items-center justify-center overflow-hidden rounded-[24px] border border-white/12 bg-[#110f14] shadow-2xl active:cursor-grabbing sm:h-[76vh]"
              >
                {failedLightboxIds[activeItem.id] ? (
                  <div className="flex flex-col items-center gap-2 text-center text-xs text-[#a599a0]">
                    <Film className="h-7 w-7 opacity-60" />
                    <span>Unable to preview this image right now</span>
                  </div>
                ) : (
                  <Image
                    src={activeItem.src}
                    alt={activeItem.alt}
                    fill
                    unoptimized={activeItem.src.startsWith("/api/")}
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
                )}
              </motion.div>
            )}

            {items.length > 1 && (
              <button
                type="button"
                aria-label="Next item"
                onClick={() => {
                  const next = items[(activeIndex + 1) % items.length];
                  if (next) onSelectId(next.id);
                }}
                className="absolute right-0 z-10 hidden h-11 w-11 items-center justify-center rounded-full border border-white/14 bg-black/60 text-white backdrop-blur-md transition-all hover:bg-white/15 sm:flex"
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
            <p className="text-sm font-medium text-[#f8f3f6] sm:text-base">
              {getCaption(activeItem)}
            </p>
            <p className="mt-1 text-[11px] text-[#9b8f96]">
              {activeItem.tag} • {activeItem.capturedAt} •{" "}
              {dict.gallery.lightboxSwipeHint}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
