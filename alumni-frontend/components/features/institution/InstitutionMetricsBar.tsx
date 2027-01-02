"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import "./InstitutionMetricsBar.css";

export interface InstitutionMetricsBarProps {
  campusKey: string;
  establishedYear: number;
  coreBranchCount: number;
  annualIntake: number;
  facultyCount: number;
  onExploreDepartments?: () => void;
}

const SNAP_EASE = [0.22, 1, 0.36, 1] as const;

function AnimatedNumber({
  value,
  campusKey,
  formatLocale = true,
}: {
  value: number;
  campusKey: string;
  formatLocale?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement>(null);
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const el = spanRef.current;
    if (!el) return;

    let rafId = 0;
    let started = false;

    const startAnimation = () => {
      if (started) return;
      started = true;

      const duration = 640;
      const startTime = performance.now();
      const startFrom = value > 1000 ? Math.max(1900, value - 45) : 0;

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(startFrom + (value - startFrom) * eased));

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          setDisplayValue(value);
        }
      };

      rafId = window.requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === "undefined") {
      rafId = window.requestAnimationFrame(startAnimation);
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [value, campusKey, prefersReducedMotion]);

  const shown = prefersReducedMotion ? value : displayValue;
  return (
    <span ref={spanRef}>
      {formatLocale ? shown.toLocaleString("en-IN") : String(shown)}
    </span>
  );
}

function FoundingRuleDiagram({
  establishedYear,
  reducedMotion,
}: {
  establishedYear: number;
  reducedMotion: boolean;
}) {
  const clamped = Math.max(1955, Math.min(2025, establishedYear));
  const markerX = 6 + ((clamped - 1955) / (2025 - 1955)) * 80;
  const ticks = [6, 22, 38, 54, 70, 86];

  return (
    <svg aria-hidden="true" viewBox="0 0 92 20" className="hum-diagram">
      <line
        x1={6}
        y1={13}
        x2={86}
        y2={13}
        className="hum-diagram__rule"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      {ticks.map((tx) => (
        <line
          key={tx}
          x1={tx}
          y1={10}
          x2={tx}
          y2={16}
          className="hum-diagram__rule"
          strokeWidth={1.2}
          strokeLinecap="round"
        />
      ))}
      <motion.g
        initial={reducedMotion ? false : { opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.14, ease: SNAP_EASE }}
      >
        <line
          x1={markerX}
          y1={4}
          x2={markerX}
          y2={17}
          className="hum-diagram__coral"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx={markerX} cy={4} r={3} className="hum-diagram__coral" />
      </motion.g>
    </svg>
  );
}

function BranchPipsDiagram({
  count,
  reducedMotion,
}: {
  count: number;
  reducedMotion: boolean;
}) {
  const safeCount = Math.max(2, Math.min(6, count));
  const step = safeCount > 1 ? 68 / (safeCount - 1) : 0;
  const xs = Array.from({ length: safeCount }, (_, i) => 12 + i * step);

  return (
    <svg aria-hidden="true" viewBox="0 0 92 20" className="hum-diagram">
      <line
        x1={12}
        y1={7}
        x2={80}
        y2={7}
        className="hum-diagram__rule"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      {xs.map((nx, idx) => (
        <motion.g
          key={idx}
          initial={reducedMotion ? false : { opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.26,
            delay: 0.08 + idx * 0.05,
            ease: SNAP_EASE,
          }}
        >
          <line
            x1={nx}
            y1={7}
            x2={nx}
            y2={14}
            className="hum-diagram__rule"
            strokeWidth={1.3}
          />
          <circle
            cx={nx}
            cy={15}
            r={3.2}
            className="hum-diagram__mint"
            strokeWidth={1.6}
          />
        </motion.g>
      ))}
    </svg>
  );
}

function IntakeBarDiagram({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 92 20" className="hum-diagram">
      <rect
        x={2}
        y={7}
        width={88}
        height={7}
        rx={3.5}
        className="hum-diagram__pear-track"
      />
      <motion.rect
        x={2}
        y={7}
        width={76}
        height={7}
        rx={3.5}
        className="hum-diagram__pear-fill"
        initial={reducedMotion ? false : { opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.36, delay: 0.12, ease: SNAP_EASE }}
      />
      <motion.rect
        x={81}
        y={7}
        width={9}
        height={7}
        rx={3.5}
        className="hum-diagram__pear-lat"
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.24, ease: SNAP_EASE }}
      />
    </svg>
  );
}

function FacultyGrowthDiagram({
  facultyCount,
  reducedMotion,
}: {
  facultyCount: number;
  reducedMotion: boolean;
}) {
  const totalCells = 12;
  const activeCells = Math.max(
    3,
    Math.min(totalCells, Math.round((facultyCount / 44) * totalCells))
  );

  return (
    <svg aria-hidden="true" viewBox="0 0 92 20" className="hum-diagram">
      {Array.from({ length: totalCells }, (_, idx) => {
        const col = idx % 6;
        const row = Math.floor(idx / 6);
        const cx = 8 + col * 14;
        const cy = 6 + row * 9;
        const isActive = idx < activeCells;

        return (
          <motion.circle
            key={idx}
            cx={cx}
            cy={cy}
            r={2.8}
            className={
              isActive ? "hum-diagram__mint-solid" : "hum-diagram__rule"
            }
            fill={isActive ? undefined : "none"}
            strokeWidth={isActive ? 0 : 1.2}
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: 0.2,
              delay: 0.06 + idx * 0.02,
              ease: SNAP_EASE,
            }}
          />
        );
      })}
    </svg>
  );
}

export default function InstitutionMetricsBar({
  campusKey,
  establishedYear,
  coreBranchCount,
  annualIntake,
  facultyCount,
  onExploreDepartments,
}: InstitutionMetricsBarProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const yearsActive = Math.max(1, new Date().getFullYear() - establishedYear);

  return (
    <div key={campusKey} className="hum-metrics" aria-label="Institution key metrics">
      <div className="hum-metrics__fringe" aria-hidden="true" />
      <div className="hum-metrics__sheet">
        <div className="hum-metrics__grid">
          {/* 1. Established — Cream card stock with coral founding tick */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0, ease: SNAP_EASE }}
            className="hum-stock"
          >
            <div className="hum-stock__head">
              <FoundingRuleDiagram
                establishedYear={establishedYear}
                reducedMotion={prefersReducedMotion}
              />
            </div>
            <div>
              <p className="hum-stock__value">
                <AnimatedNumber
                  value={establishedYear}
                  campusKey={campusKey}
                  formatLocale={false}
                />
              </p>
              <p className="hum-stock__label">Established</p>
              <p className="hum-stock__caption">
                <mark className="hum-mark">{yearsActive}+ years</mark> of diploma engineering
              </p>
            </div>
          </motion.div>

          {/* 2. Core branches — Pressable cream card stock */}
          <motion.button
            type="button"
            onClick={onExploreDepartments}
            aria-label={`View ${coreBranchCount} core branches`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05, ease: SNAP_EASE }}
            className="hum-stock hum-stock--interactive"
          >
            <div className="hum-stock__head">
              <BranchPipsDiagram
                count={coreBranchCount}
                reducedMotion={prefersReducedMotion}
              />
            </div>
            <div>
              <p className="hum-stock__value">
                <AnimatedNumber value={coreBranchCount} campusKey={campusKey} />
              </p>
              <p className="hum-stock__label">Core branches</p>
              <p className="hum-stock__caption">Three-year BTEUP diploma</p>
              <span className="hum-stock__link-cue">See branches</span>
            </div>
          </motion.button>

          {/* 3. Annual intake — Primary pear card stock (spring posture) */}
          <motion.button
            type="button"
            onClick={onExploreDepartments}
            aria-label={`View annual intake of ${annualIntake} seats`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1, ease: SNAP_EASE }}
            className="hum-stock hum-stock--interactive hum-stock--pear"
          >
            <div className="hum-stock__head">
              <IntakeBarDiagram reducedMotion={prefersReducedMotion} />
            </div>
            <div>
              <p className="hum-stock__value">
                <AnimatedNumber value={annualIntake} campusKey={campusKey} />
              </p>
              <p className="hum-stock__label">Annual intake</p>
              <p className="hum-stock__caption">
                75 regular + 7 lateral per branch
              </p>
              <span className="hum-stock__link-cue">Explore seats</span>
            </div>
          </motion.button>

          {/* 4. Faculty & staff — Cream card stock with mint growth dots */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15, ease: SNAP_EASE }}
            className="hum-stock"
          >
            <div className="hum-stock__head">
              <FacultyGrowthDiagram
                facultyCount={facultyCount}
                reducedMotion={prefersReducedMotion}
              />
            </div>
            <div>
              <p className="hum-stock__value">
                <AnimatedNumber value={facultyCount} campusKey={campusKey} />
              </p>
              <p className="hum-stock__label">Faculty &amp; staff</p>
              <p className="hum-stock__caption">Teaching &amp; workshop teams</p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
