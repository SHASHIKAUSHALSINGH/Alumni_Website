"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import "./InstitutionDepartmentCard.css";

export interface InstitutionDepartmentCardProps {
  href: string;
  name: string;
  totalSeats: number;
  regularSeats?: number;
  lateralSeats?: number;
  Icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  index?: number;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

const DUSK_EASE = [0.22, 1, 0.36, 1] as const;

export default function InstitutionDepartmentCard({
  href,
  name,
  totalSeats,
  regularSeats = 75,
  lateralSeats = 7,
  Icon,
  index = 0,
  onMouseEnter,
  onMouseLeave,
}: InstitutionDepartmentCardProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.36,
        delay: prefersReducedMotion ? 0 : Math.min(index * 0.06, 0.24),
        ease: DUSK_EASE,
      }}
      viewport={{ once: true, amount: 0.2 }}
      className="h-full"
    >
      <Link
        href={href}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className="dusk-dept-card"
      >
        <div className="space-y-4">
          {/* Header Row: Quiet Emblem + Title (Left) & Tabular Seat Count (Right) */}
          <div className="dusk-dept-card__head">
            <div className="dusk-dept-card__identity">
              <span className="dusk-dept-card__emblem" aria-hidden="true">
                <Icon className="w-[18px] h-[18px]" strokeWidth={1.6} />
              </span>
              <div className="min-w-0">
                <h3 className="dusk-dept-card__title">{name}</h3>
              </div>
            </div>

            <div
              className="dusk-dept-card__seats"
              aria-label={`${totalSeats} seats`}
            >
              <span className="dusk-dept-card__seats-num">{totalSeats}</span>
              <span className="dusk-dept-card__seats-unit">seats</span>
            </div>
          </div>

          {/* Ruled Inner Ledger Strip */}
          <div className="dusk-dept-card__ledger">
            <span className="dusk-dept-card__spec">
              <span className="dusk-dept-card__spec-label">Regular</span>
              <span className="dusk-dept-card__spec-val">{regularSeats}</span>
            </span>
            <span aria-hidden="true" className="dusk-dept-card__divider" />
            <span className="dusk-dept-card__spec">
              <span className="dusk-dept-card__spec-label">Lateral</span>
              <span className="dusk-dept-card__spec-val">{lateralSeats}</span>
            </span>
            <span aria-hidden="true" className="dusk-dept-card__divider" />
            <span className="dusk-dept-card__spec">
              <span className="dusk-dept-card__spec-label">Board</span>
              <span className="dusk-dept-card__spec-val">BTEUP</span>
            </span>
          </div>
        </div>

        {/* Footer Row: Apricot Open Signal (Left) & Dusk Periwinkle Pill (Right) */}
        <div className="dusk-dept-card__foot">
          <span className="dusk-dept-card__status">
            <span aria-hidden="true" className="dusk-dept-card__dot" />
            <span>Faculty &amp; alumni</span>
          </span>

          <span className="dusk-dept-card__cta">
            <span>View branch</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
