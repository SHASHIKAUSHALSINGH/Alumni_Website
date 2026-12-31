"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ImageOff, Maximize2, X } from "lucide-react";

export function resolveAlumniPhoto(record?: {
  profilePhoto?: string | null;
  photoUrl?: string | null;
  photo?: string | null;
} | null): string {
  if (!record) return "";
  const candidate =
    record.profilePhoto?.trim() ||
    record.photoUrl?.trim() ||
    record.photo?.trim() ||
    "";
  return candidate;
}

export function getInitials(name?: string | null): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export type AlumniAvatarSize = "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<AlumniAvatarSize, string> = {
  sm: "w-9 h-9 text-xs",
  md: "w-10 h-10 text-xs",
  lg: "w-14 h-14 text-base",
  xl: "w-28 h-28 text-2xl",
};

interface AlumniAvatarProps {
  src?: string | null;
  name: string;
  size?: AlumniAvatarSize;
  enableLightbox?: boolean;
  showNoPhotoIndicator?: boolean;
  glowRing?: boolean;
  className?: string;
}

export default function AlumniAvatar({
  src,
  name,
  size = "md",
  enableLightbox = true,
  showNoPhotoIndicator = false,
  glowRing = false,
  className = "",
}: AlumniAvatarProps) {
  const trimmedSrc = (src || "").trim();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(
    null
  );
  const [lightboxStatus, setLightboxStatus] = useState<
    "loading" | "loaded" | "error"
  >("loading");

  const hasValidPhoto = Boolean(trimmedSrc) && failedSrc !== trimmedSrc;
  const initials = getInitials(name);
  const canZoom = hasValidPhoto && enableLightbox;

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setLightboxOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen]);

  const handleOpenLightbox = (e: React.MouseEvent) => {
    if (!canZoom) return;
    e.stopPropagation();
    setLightboxStatus("loading");
    setDimensions(null);
    setLightboxOpen(true);
  };

  return (
    <>
      <div className={`relative inline-flex flex-col items-center shrink-0 ${className}`}>
        <div
          role={canZoom ? "button" : undefined}
          tabIndex={canZoom ? 0 : undefined}
          aria-label={canZoom ? `Inspect ${name}'s profile photo` : undefined}
          onClick={handleOpenLightbox}
          onKeyDown={(e) => {
            if (canZoom && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              e.stopPropagation();
              setLightboxStatus("loading");
              setDimensions(null);
              setLightboxOpen(true);
            }
          }}
          className={`group relative rounded-full overflow-hidden flex items-center justify-center font-bold select-none transition-all duration-200 ${
            SIZE_CLASSES[size]
          } ${
            glowRing
              ? "ring-2 ring-[#F43F9E]/60 shadow-[0_0_24px_rgba(244,63,158,0.22)]"
              : "ring-1 ring-[#EBE7E2]/15"
          } ${
            hasValidPhoto
              ? "bg-[#131711]"
              : "bg-[#1E241B] text-[#C6F432]"
          } ${
            canZoom
              ? "cursor-zoom-in hover:ring-[#F43F9E]/80"
              : ""
          }`}
        >
          {hasValidPhoto ? (
            <>
              <img
                src={trimmedSrc}
                alt={name}
                onError={() => setFailedSrc(trimmedSrc)}
                className="w-full h-full object-cover"
              />
              {canZoom && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 bg-[#0A0D09]/55 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-1 text-[#EBE7E2]`}
                >
                  <Maximize2
                    className={size === "xl" ? "w-5 h-5 text-[#C6F432]" : "w-3.5 h-3.5"}
                  />
                  {size === "xl" && (
                    <span className="text-[10px] font-semibold tracking-wide uppercase">
                      Zoom
                    </span>
                  )}
                </div>
              )}
            </>
          ) : (
            <span>{initials}</span>
          )}
        </div>

        {showNoPhotoIndicator && !hasValidPhoto && (
          <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFB800]/12 border border-[#FFB800]/30 text-[10px] font-semibold text-[#FFB800] whitespace-nowrap">
            <ImageOff className="w-2.5 h-2.5" />
            <span>No Photo</span>
          </span>
        )}
      </div>

      {/* Full-Resolution Photo Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && hasValidPhoto && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${name} full resolution photo`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-[100] bg-[#0A0D09]/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl rounded-2xl bg-[#131711] border border-[#EBE7E2]/15 shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#EBE7E2]/[0.08]">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#EBE7E2] truncate">
                    {name}
                  </p>
                  <p className="text-xs text-[#EBE7E2]/55 flex items-center gap-2 mt-0.5">
                    <span>
                      Status:{" "}
                      <span
                        className={
                          lightboxStatus === "loaded"
                            ? "text-[#C6F432] font-medium"
                            : lightboxStatus === "error"
                              ? "text-[#FF4D5E] font-medium"
                              : "text-[#FFB800] font-medium"
                        }
                      >
                        {lightboxStatus === "loaded"
                          ? "Loaded"
                          : lightboxStatus === "error"
                            ? "Load Failed"
                            : "Loading..."}
                      </span>
                    </span>
                    {dimensions && (
                      <>
                        <span>•</span>
                        <span className="tabular-nums">
                          {dimensions.w} × {dimensions.h} px
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close photo lightbox"
                  className="p-2 rounded-lg bg-[#EBE7E2]/[0.06] hover:bg-[#EBE7E2]/[0.12] text-[#EBE7E2]/80 hover:text-[#EBE7E2] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Image Surface */}
              <div className="bg-[#0A0D09] flex items-center justify-center p-4 sm:p-6 max-h-[75vh] overflow-auto">
                <img
                  src={trimmedSrc}
                  alt={name}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setDimensions({
                      w: img.naturalWidth,
                      h: img.naturalHeight,
                    });
                    setLightboxStatus("loaded");
                  }}
                  onError={() => setLightboxStatus("error")}
                  className="max-w-full max-h-[68vh] rounded-xl object-contain ring-1 ring-[#EBE7E2]/10"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
