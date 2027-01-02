"use client";

import { useState, type ComponentType } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Award, BookOpen, Building2, GraduationCap } from "lucide-react";
import "./FacultyProfileCard.css";

export interface FacultyProfileMeta {
  icon: "qualification" | "department" | "award" | "subject";
  label: string;
}

export interface FacultyProfileCardProps {
  variant?: "principal" | "faculty";
  name: string;
  roleLabel: string;
  isHighlightedRole?: boolean;
  bio: string;
  photoUrl?: string;
  initials: string;
  campusTag?: string;
  metas?: FacultyProfileMeta[];
  extraDetails?: string;
  index?: number;
}

const ICON_MAP: Record<
  FacultyProfileMeta["icon"],
  ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  qualification: GraduationCap,
  department: Building2,
  award: Award,
  subject: BookOpen,
};

const CARD_EASE = [0.22, 1, 0.36, 1] as const;

export default function FacultyProfileCard({
  variant = "faculty",
  name,
  roleLabel,
  isHighlightedRole = false,
  bio,
  photoUrl,
  initials,
  campusTag,
  metas = [],
  extraDetails,
  index = 0,
}: FacultyProfileCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const showPhoto = Boolean(photoUrl) && !imgFailed;
  const isPrincipal = variant === "principal";

  // Avoid repeating a campusTag on the plate when the exact same label is in footer metas
  const plateLabel =
    campusTag &&
    !metas.some(
      (m) => m.label.trim().toLowerCase() === campusTag.trim().toLowerCase()
    )
      ? campusTag
      : undefined;

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.34,
        delay: prefersReducedMotion ? 0 : Math.min(index * 0.05, 0.25),
        ease: CARD_EASE,
      }}
      viewport={{ once: true, amount: 0.15 }}
      className="fp-card"
    >
      {/* Inset Architectural Portrait / Monogram Plate */}
      <div
        className={`fp-card__media ${
          isPrincipal ? "fp-card__media--principal" : "fp-card__media--faculty"
        }`}
      >
        <span
          className={`fp-card__role-pill ${
            isHighlightedRole ? "fp-card__role-pill--hod" : ""
          }`}
        >
          {roleLabel}
        </span>

        {showPhoto ? (
          <img
            src={photoUrl}
            alt={name}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="fp-card__monogram-wrap">
            <svg
              aria-hidden="true"
              viewBox="0 0 320 200"
              preserveAspectRatio="xMidYMid slice"
              className="fp-card__rings"
            >
              <circle
                cx="160"
                cy="100"
                r="58"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
              <circle
                cx="160"
                cy="100"
                r="92"
                fill="none"
                stroke="rgba(255,255,255,0.055)"
                strokeWidth="1"
                strokeDasharray="3 6"
              />
              <circle
                cx="160"
                cy="100"
                r="132"
                fill="none"
                stroke="rgba(255,255,255,0.04)"
                strokeWidth="1"
              />
            </svg>
            <span className="fp-card__tick fp-card__tick--tr" aria-hidden="true" />
            <span className="fp-card__tick fp-card__tick--bl" aria-hidden="true" />
            <span className="fp-card__tick fp-card__tick--br" aria-hidden="true" />

            <div className="fp-card__monogram-disc" aria-hidden="true">
              {initials}
            </div>

            {plateLabel && (
              <span className="fp-card__plate-label">{plateLabel}</span>
            )}
          </div>
        )}
      </div>

      {/* Editorial Body */}
      <div className="fp-card__body">
        <div>
          <h3
            className={`fp-card__name ${
              isPrincipal ? "fp-card__name--principal" : ""
            }`}
          >
            {name}
          </h3>
          <p className="fp-card__bio">{bio}</p>
        </div>

        <div>
          <div className="fp-card__footer">
            {/* Left: Quiet Icon + Metadata Pairs */}
            {metas.length > 0 && (
              <div className="fp-card__metas">
                {metas.slice(0, 2).map((item, idx) => {
                  const Icon = ICON_MAP[item.icon];
                  return (
                    <span key={`${item.label}-${idx}`} className="fp-card__meta">
                      <Icon className="fp-card__meta-icon" strokeWidth={1.6} />
                      <span>{item.label}</span>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Right: Profile Drawer Toggle (only when extraDetails is provided) */}
            {extraDetails && (
              <button
                type="button"
                aria-expanded={isDetailsOpen}
                onClick={() => setIsDetailsOpen((prev) => !prev)}
                className="fp-card__toggle-btn"
              >
                {isDetailsOpen ? "Hide" : "Profile"}
              </button>
            )}
          </div>

          {/* Expandable Profile Details Drawer */}
          <AnimatePresence initial={false}>
            {isDetailsOpen && extraDetails && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: CARD_EASE }}
                className="fp-card__drawer"
              >
                <p>{extraDetails}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  );
}
