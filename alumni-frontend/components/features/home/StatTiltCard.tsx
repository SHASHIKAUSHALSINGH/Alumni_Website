"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
} from "react";

export type StatAccentTheme = "sky" | "emerald" | "amber";

export interface StatTiltCardProps {
  label: string;
  numericValue: number;
  showPlus?: boolean;
  description: string;
  icon: ComponentType<{ className?: string }>;
  accent: StatAccentTheme;
  animationDelay?: string;
}

const ACCENT_STYLES: Record<
  StatAccentTheme,
  { badge: string; plus: string }
> = {
  sky: {
    badge: "bg-sky-50 text-sky-600 border border-sky-100",
    plus: "text-sky-600",
  },
  emerald: {
    badge: "bg-emerald-50 text-emerald-600 border border-emerald-100",
    plus: "text-emerald-600",
  },
  amber: {
    badge: "bg-amber-50 text-amber-600 border border-amber-100",
    plus: "text-amber-600",
  },
};

function ScrollCountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [count, setCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      setReducedMotion(
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    const fallbackTimer = window.setTimeout(() => {
      setHasEntered(true);
    }, 80);

    observer.observe(el);
    return () => {
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!hasEntered || reducedMotion) return;

    const duration = 1200;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOutCubic = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(easeOutCubic * value));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setCount(value);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasEntered, reducedMotion, value]);

  return <span ref={ref}>{reducedMotion ? value : count}</span>;
}

export default function StatTiltCard({
  label,
  numericValue,
  showPlus = true,
  description,
  icon: Icon,
  accent,
  animationDelay = "0s",
}: StatTiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [sheen, setSheen] = useState({ x: 0, y: 0 });
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    setIsCoarsePointer(window.matchMedia("(pointer: coarse)").matches);
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }, []);

  const tiltEnabled = !isCoarsePointer && !reducedMotion;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!tiltEnabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const px = mouseX / rect.width - 0.5;
    const py = mouseY / rect.height - 0.5;

    setTilt({ rx: -py * 12, ry: px * 12 });
    setSheen({ x: mouseX, y: mouseY });
    if (!isHovering) setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setTilt({ rx: 0, ry: 0 });
  };

  const styles = ACCENT_STYLES[accent];

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative rounded-2xl p-[1.5px] bg-slate-200/80 overflow-hidden shadow-[0_14px_32px_-12px_rgba(15,23,42,0.12)] hover:shadow-[0_22px_42px_-12px_rgba(14,116,144,0.22)] will-change-transform"
      style={{
        transformStyle: "preserve-3d",
        transform: isHovering
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(1.02, 1.02, 1.02)`
          : "perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
        transition: isHovering
          ? "transform 80ms ease-out, box-shadow 250ms ease-out"
          : "transform 450ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 350ms ease-out",
      }}
    >
      {/* Slow-Rotating Conic-Gradient Perimeter Beam */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[-100%] ${
          reducedMotion ? "" : "animate-[spin_6s_linear_infinite]"
        }`}
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0deg, transparent 210deg, #0284c7 255deg, #10b981 305deg, #f59e0b 345deg, transparent 360deg)",
          animationDelay,
        }}
      />

      {/* Pure Solid White Card Interior with 3D Depth Layers */}
      <div
        className="relative z-10 h-full w-full rounded-[14.5px] bg-white p-6 flex flex-col justify-between overflow-hidden"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Dynamic Cursor-Tracking Specular Sheen */}
        {tiltEnabled && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-200 ${
              isHovering ? "opacity-100" : "opacity-0"
            }`}
            style={{
              background: `radial-gradient(320px circle at ${sheen.x}px ${sheen.y}px, rgba(255,255,255,0.65), transparent 65%)`,
            }}
          />
        )}

        {/* Top Row: Split Header (Label Top-Left, Semantic Icon Badge Top-Right) */}
        <div
          className="flex items-start justify-between gap-3"
          style={{ transformStyle: "preserve-3d" }}
        >
          <h3
            className="text-sm font-semibold tracking-wide text-slate-600 pt-1"
            style={{ transform: "translateZ(12px)" }}
          >
            {label}
          </h3>
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${styles.badge}`}
            style={{ transform: "translateZ(20px)" }}
          >
            <Icon className="w-5 h-5" />
          </div>
        </div>

        {/* Hero Number + Concise Subtext */}
        <div style={{ transformStyle: "preserve-3d" }}>
          <div
            className="flex items-baseline gap-0.5 text-4xl md:text-5xl font-extrabold tracking-tight tabular-nums text-slate-900 mt-4"
            style={{ transform: "translateZ(26px)" }}
          >
            <ScrollCountUp value={numericValue} />
            {showPlus && (
              <span aria-hidden="true" className={`font-bold ${styles.plus}`}>
                +
              </span>
            )}
          </div>
          <p
            className="text-sm text-slate-500 mt-2"
            style={{ transform: "translateZ(12px)" }}
          >
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
