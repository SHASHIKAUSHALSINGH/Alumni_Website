"use client";

import { useState } from "react";
import { FALLBACK_EMPLOYERS } from "./homeHelpers";

interface EmployerMarqueeProps {
  employers?: string[];
}

export default function EmployerMarquee({
  employers = FALLBACK_EMPLOYERS,
}: EmployerMarqueeProps) {
  const items = employers.length > 0 ? employers : FALLBACK_EMPLOYERS;
  const [isPaused, setIsPaused] = useState(false);

  // Scale duration proportionally so speed stays smooth even with 20-30 employers
  const durationSec = Math.max(24, Math.min(55, items.length * 2.4));

  return (
    <div className="pt-2 pb-12 sm:pb-14">
      <style>{`
        @keyframes alumni-marquee-ltr {
          0% {
            transform: translate3d(-50%, 0, 0);
          }
          100% {
            transform: translate3d(0%, 0, 0);
          }
        }
      `}</style>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <p className="text-[11px] uppercase tracking-[0.18em] text-slate-600 text-center font-semibold mb-4">
          WHERE OUR ALUMNI WORK
        </p>

        <div
          className="relative overflow-hidden w-full"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Light edge fade masks matching #EAF3EE */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-20 z-10 bg-gradient-to-r from-[#EAF3EE] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 z-10 bg-gradient-to-l from-[#EAF3EE] to-transparent"
          />

          <div
            className="flex w-max will-change-transform"
            style={{
              animationName: "alumni-marquee-ltr",
              animationDuration: `${durationSec}s`,
              animationTimingFunction: "linear",
              animationIterationCount: "infinite",
              animationPlayState: isPaused ? "paused" : "running",
            }}
          >
            <div className="flex shrink-0 items-center gap-3 pr-3 py-1">
              {items.map((employer, idx) => (
                <span
                  key={`primary-${employer}-${idx}`}
                  className="bg-white border border-slate-200/80 text-slate-800 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap shadow-sm"
                >
                  {employer}
                </span>
              ))}
            </div>
            <div
              className="flex shrink-0 items-center gap-3 pr-3 py-1"
              aria-hidden="true"
            >
              {items.map((employer, idx) => (
                <span
                  key={`duplicate-${employer}-${idx}`}
                  className="bg-white border border-slate-200/80 text-slate-800 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap shadow-sm"
                >
                  {employer}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
