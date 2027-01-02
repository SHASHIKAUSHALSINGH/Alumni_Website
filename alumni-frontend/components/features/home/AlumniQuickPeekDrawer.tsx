"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Check,
  GraduationCap,
  Linkedin,
  MapPin,
  Share2,
  X,
} from "lucide-react";
import {
  HOME_MOTION_TRANSITION,
  safeHttpUrl,
  type FeaturedAlumniItem,
} from "./homeHelpers";

interface AlumniQuickPeekDrawerProps {
  alumnus: FeaturedAlumniItem | null;
  onClose: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const success = document.execCommand("copy");
    document.body.removeChild(textarea);
    return success;
  } catch {
    return false;
  }
}

export default function AlumniQuickPeekDrawer({
  alumnus,
  onClose,
}: AlumniQuickPeekDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [copiedForId, setCopiedForId] = useState<string | null>(null);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState(true);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const updateViewport = () => {
      setIsDesktop(window.innerWidth >= 768);
    };
    updateViewport();
    window.addEventListener("resize", updateViewport, { passive: true });
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  useEffect(() => {
    if (!alumnus) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCopiedForId(null);
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [alumnus, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleClose = () => {
    setCopiedForId(null);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    onClose();
  };

  const handleShareProfile = async () => {
    if (!alumnus) return;
    const targetId = alumnus.publicId || alumnus.id;
    const shareUrl = `${window.location.origin}/alumni/${encodeURIComponent(targetId)}`;

    let didCopy = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        didCopy = true;
      } catch {
        didCopy = copyTextFallback(shareUrl);
      }
    } else {
      didCopy = copyTextFallback(shareUrl);
    }

    if (didCopy) {
      const activeId = alumnus.id;
      setCopiedForId(activeId);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedForId(null);
        copyTimerRef.current = null;
      }, 2000);
    }
  };

  const copied = Boolean(alumnus && copiedForId === alumnus.id);
  const safeLinkedin = alumnus ? safeHttpUrl(alumnus.linkedin) : "";
  const showPhoto =
    Boolean(alumnus?.photoUrl) && failedImageUrl !== alumnus?.photoUrl;

  return (
    <AnimatePresence>
      {alumnus && (
        <div className="fixed inset-0 z-[60] overflow-hidden">
          {/* Backdrop */}
          <motion.div
            aria-hidden="true"
            onClick={handleClose}
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/45 backdrop-blur-xs"
          />

          {/* Slide-over (desktop) / Bottom Sheet (mobile) */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-peek-name"
            initial={
              prefersReducedMotion
                ? false
                : isDesktop
                  ? { opacity: 0, x: 40 }
                  : { opacity: 0, y: 40 }
            }
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={
              prefersReducedMotion
                ? undefined
                : isDesktop
                  ? { opacity: 0, x: 40 }
                  : { opacity: 0, y: 40 }
            }
            transition={HOME_MOTION_TRANSITION}
            className="fixed inset-x-0 bottom-0 max-h-[88vh] rounded-t-3xl overflow-y-auto md:inset-y-0 md:right-0 md:left-auto md:bottom-auto md:max-h-none md:h-full md:w-full md:max-w-md md:rounded-l-3xl md:rounded-tr-none bg-white border border-black/[0.08] shadow-2xl flex flex-col justify-between"
          >
            <div className="p-6 sm:p-7">
              {/* Mobile drag handle visual */}
              <div
                aria-hidden="true"
                className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-5 md:hidden"
              />

              {/* Header */}
              <div className="flex items-start justify-between gap-4 mb-6">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#313607]/10 border border-black/[0.08] shrink-0 flex items-center justify-center">
                    {showPhoto ? (
                      <img
                        src={alumnus.photoUrl}
                        alt={alumnus.name}
                        onError={() => setFailedImageUrl(alumnus.photoUrl)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xl font-bold text-[#313607]">
                        {getInitials(alumnus.name)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3
                      id="quick-peek-name"
                      className="text-xl font-bold text-[#1C2117] leading-snug"
                    >
                      {alumnus.name}
                    </h3>
                    {alumnus.role && (
                      <p className="text-sm font-medium text-[#1C2117]/80 mt-0.5">
                        {alumnus.role}
                      </p>
                    )}
                    {alumnus.company && (
                      <p className="text-sm font-semibold text-[#313607] flex items-center gap-1.5 mt-1">
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{alumnus.company}</span>
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close quick peek"
                  className="p-2 rounded-full text-[#1C2117]/60 hover:text-[#1C2117] hover:bg-black/[0.06] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Academic & Campus Badges */}
              <div className="flex flex-wrap items-center gap-2 mb-5">
                {alumnus.batch && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBE7E2]/70 border border-black/[0.08] text-xs font-semibold text-[#1C2117]">
                    <GraduationCap className="w-3.5 h-3.5 text-[#313607]" />
                    <span>Batch of {alumnus.batch}</span>
                  </span>
                )}
                {alumnus.branch && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#313607]/[0.08] border border-[#313607]/15 text-xs font-semibold text-[#313607]">
                    {alumnus.branch}
                  </span>
                )}
                {alumnus.campusName && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-black/[0.08] text-xs font-medium text-[#1C2117]/75">
                    {alumnus.campusName}
                  </span>
                )}
              </div>

              {/* Location */}
              {alumnus.location && (
                <div className="flex items-center gap-2 text-sm text-[#1C2117]/70 mb-5 pb-5 border-b border-black/[0.06]">
                  <MapPin className="w-4 h-4 text-[#313607] shrink-0" />
                  <span>{alumnus.location}</span>
                </div>
              )}

              {/* Bio */}
              {alumnus.bio && (
                <div className="mb-6">
                  <h4 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-black/45 mb-2">
                    About
                  </h4>
                  <p className="text-sm text-[#1C2117]/80 leading-relaxed whitespace-pre-line">
                    {alumnus.bio}
                  </p>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="p-6 sm:p-7 pt-4 border-t border-black/[0.08] bg-[#EBE7E2]/35 space-y-3">
              <div className="flex items-center gap-2.5">
                {safeLinkedin && (
                  <a
                    href={safeLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#EBE7E2]/60 border border-black/[0.1] text-[#1C2117] text-xs sm:text-sm font-semibold transition-colors no-underline"
                  >
                    <Linkedin className="w-4 h-4 text-[#313607]" />
                    <span>LinkedIn</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleShareProfile}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#EBE7E2]/60 border border-black/[0.1] text-[#1C2117] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-[#313607]" />
                      <span className="text-[#313607]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-[#313607]" />
                      <span>Share Profile</span>
                    </>
                  )}
                </button>
              </div>

              <Link
                href={alumnus.profileUrl}
                onClick={handleClose}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#313607] hover:bg-[#1C2117] text-white text-sm font-semibold transition-colors no-underline"
              >
                <span>View Full Profile</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
