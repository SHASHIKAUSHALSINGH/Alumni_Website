"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, MapPin } from "lucide-react";

export type BlueprintDeptKey =
  | "civil"
  | "electrical"
  | "electronics"
  | "mechanical";

export interface CampusLandmark {
  x: number;
  y: number;
  title: string;
  desc: string;
}

export interface InstitutionHeroData {
  id: string;
  code: string;
  name: string;
  estYear: number | string;
  description: string;
  locationLabel: string;
  campusImage: string;
  directoryHref: string;
  landmarks?: CampusLandmark[];
}

export interface InstitutionHeroProps {
  institution: InstitutionHeroData;
  highlightedDeptKey?: BlueprintDeptKey | null;
  highlightedDeptName?: string | null;
}

interface CalibrationRipple {
  x: number;
  y: number;
  startTime: number;
  duration: number;
  maxRadius: number;
}

interface MotifState {
  energy: number;
  boost: number;
}

function useMagneticTransform() {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<{
    transform: string;
    transition: string;
  }>({
    transform: "translate3d(0px, 0px, 0)",
    transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
  });

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (typeof window === "undefined") return;
    if (
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    const dx = Math.max(-4, Math.min(4, relX * 8));
    const dy = Math.max(-4, Math.min(4, relY * 8));

    setStyle({
      transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`,
      transition: "transform 80ms ease-out",
    });
  };

  const handleMouseLeave = () => {
    setStyle({
      transform: "translate3d(0px, 0px, 0)",
      transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
    });
  };

  return { ref, style, handleMouseMove, handleMouseLeave };
}

function MagneticWrapper({ children }: { children: ReactNode }) {
  const { ref, style, handleMouseMove, handleMouseLeave } =
    useMagneticTransform();

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={style}
      className="inline-flex will-change-transform"
    >
      {children}
    </div>
  );
}

function drawGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number,
  angle: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  ctx.beginPath();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.68;
    const a4 = a0 + step * 0.78;

    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) {
      ctx.moveTo(p0x, p0y);
    } else {
      ctx.lineTo(p0x, p0y);
    }
    ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
  }
  ctx.closePath();
  ctx.stroke();

  // Inner hub & pitch circle
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.2, 0, Math.PI * 2);
  ctx.stroke();

  // 4 radial spokes
  for (let s = 0; s < 4; s++) {
    const sa = (s * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(sa) * innerR * 0.2, Math.sin(sa) * innerR * 0.2);
    ctx.lineTo(Math.cos(sa) * innerR * 0.52, Math.sin(sa) * innerR * 0.52);
    ctx.stroke();
  }

  ctx.restore();
}

export default function InstitutionHero({
  institution,
  highlightedDeptKey = null,
  highlightedDeptName = null,
}: InstitutionHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const leftPanelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  // Latest highlightedDeptKey ref for the canvas RAF loop without restarting it
  const highlightedDeptRef = useRef<BlueprintDeptKey | null>(
    highlightedDeptKey
  );
  useEffect(() => {
    highlightedDeptRef.current = highlightedDeptKey;
  }, [highlightedDeptKey]);

  // Left-panel kinetic engineering blueprints canvas loop
  useEffect(() => {
    const leftPanel = leftPanelRef.current;
    const canvas = canvasRef.current;
    if (!leftPanel || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = leftPanel.clientWidth;
    let height = leftPanel.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const resize = () => {
      width = leftPanel.clientWidth;
      height = leftPanel.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(leftPanel);

    const pointer = { x: -9999, y: -9999, active: false };
    const ripples: CalibrationRipple[] = [];

    const motifs: Record<BlueprintDeptKey, MotifState> = {
      civil: { energy: 0.16, boost: 0 },
      electrical: { energy: 0.16, boost: 0 },
      electronics: { energy: 0.16, boost: 0 },
      mechanical: { energy: 0.16, boost: 0 },
    };

    let gearAngle = 0;
    let gearVelocity = 0.22; // idle rad/s
    let wavePhase = 0;
    let pcbPulseT = 0;
    let lastTime = performance.now();

    const getMotifCenters = (w: number, h: number) => ({
      civil: { x: w * 0.78, y: h * 0.16 },
      electrical: { x: w * 0.8, y: h * 0.5 },
      electronics: { x: w * 0.74, y: h * 0.82 },
      mechanical: { x: w * 0.13, y: h * 0.8 },
    });

    const onPointerMove = (e: PointerEvent) => {
      const rect = leftPanel.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
    };

    const onPanelClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("a, button")) return;

      const rect = leftPanel.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      ripples.push({
        x: cx,
        y: cy,
        startTime: performance.now(),
        duration: 950,
        maxRadius: Math.max(width, height) * 0.42,
      });

      // Energize nearby motifs & spin up mechanical gears
      const centers = getMotifCenters(width, height);
      (Object.keys(centers) as BlueprintDeptKey[]).forEach((key) => {
        const dist = Math.hypot(centers[key].x - cx, centers[key].y - cy);
        const proximity = Math.max(0.28, 1 - dist / 340);
        motifs[key].boost = Math.min(1, motifs[key].boost + proximity * 0.85);
      });
      gearVelocity = Math.min(3.2, gearVelocity + 1.9);
    };

    leftPanel.addEventListener("pointermove", onPointerMove);
    leftPanel.addEventListener("pointerleave", onPointerLeave);
    leftPanel.addEventListener("click", onPanelClick);

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const centers = getMotifCenters(width, height);
      const activeDept = highlightedDeptRef.current;

      // Update motif energies
      (Object.keys(centers) as BlueprintDeptKey[]).forEach((key) => {
        const state = motifs[key];
        state.boost = Math.max(0, state.boost - dt * 0.72);

        let target = 0.16;

        if (pointer.active) {
          const dist = Math.hypot(
            centers[key].x - pointer.x,
            centers[key].y - pointer.y
          );
          if (dist < 200) {
            const falloff = 1 - dist / 200;
            const smoothFalloff = falloff * falloff * (3 - 2 * falloff);
            target = Math.max(target, 0.16 + smoothFalloff * 0.72);
          }
        }

        if (state.boost > 0) {
          target = Math.max(target, 0.16 + state.boost * 0.72);
        }

        if (activeDept === key) {
          const pulse = 0.78 + Math.sin(now * 0.006) * 0.08;
          target = Math.max(target, pulse);
        }

        state.energy += (Math.min(0.88, target) - state.energy) * Math.min(1, dt * 8);
      });

      // Mechanical gear velocity spring back to 0.22 rad/s
      const mechTargetVel =
        0.22 + (motifs.mechanical.energy - 0.16) * 2.1;
      gearVelocity += (mechTargetVel - gearVelocity) * Math.min(1, dt * 3.5);
      if (!prefersReducedMotion) {
        gearAngle += gearVelocity * dt;
        const elecFactor = 1 + (motifs.electrical.energy - 0.16) * 2.4;
        wavePhase += dt * 2.6 * elecFactor;
        const pcbSpeed = 0.28 + (motifs.electronics.energy - 0.16) * 1.15;
        pcbPulseT = (pcbPulseT + dt * pcbSpeed) % 1;
      }

      // 2. ELECTRICAL ENGINEERING: AC Sine Wave + 4-Arc Transformer Windings (mid-right)
      {
        const { x, y } = centers.electrical;
        const alpha = motifs.electrical.energy;
        const boostNorm = Math.max(0, (alpha - 0.16) / 0.72);
        const waveW = Math.min(140, width * 0.3);
        const xStart = x - waveW / 2;
        const amp = 10 + boostNorm * 8;
        const freq = 2.4 + boostNorm * 1.4;

        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(xStart, y - 10);
        ctx.lineTo(xStart + waveW, y - 10);
        ctx.stroke();
        ctx.setLineDash([]);

        // Flowing AC sine wave
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const px = xStart + t * waveW;
          const py = y - 10 + Math.sin(t * Math.PI * 2 * freq - wavePhase) * amp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // 4-arc transformer coil windings below
        const coilY = y + 20;
        const arcR = 7.5;
        const coilStartX = x - arcR * 4;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(coilStartX - 10, coilY);
        ctx.lineTo(coilStartX, coilY);
        for (let c = 0; c < 4; c++) {
          const arcCx = coilStartX + arcR + c * arcR * 2;
          ctx.arc(arcCx, coilY, arcR, Math.PI, 0, false);
        }
        ctx.lineTo(coilStartX + arcR * 8 + 10, coilY);
        ctx.stroke();

        // Parallel transformer core lines
        ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.7).toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(coilStartX, coilY + 6);
        ctx.lineTo(coilStartX + arcR * 8, coilY + 6);
        ctx.moveTo(coilStartX, coilY + 10);
        ctx.lineTo(coilStartX + arcR * 8, coilY + 10);
        ctx.stroke();
        ctx.restore();
      }

      // 3. ELECTRONICS ENGINEERING: Angled PCB Traces + Terminal Pads + Signal Micro-Pulses (bottom-right)
      {
        const { x, y } = centers.electronics;
        const alpha = motifs.electronics.energy;
        const boostNorm = Math.max(0, (alpha - 0.16) / 0.72);

        const traces: Array<Array<[number, number]>> = [
          [
            [x - 68, y + 10],
            [x - 30, y + 10],
            [x - 12, y - 8],
            [x + 34, y - 8],
            [x + 50, y - 22],
          ],
          [
            [x - 56, y + 22],
            [x - 10, y + 22],
            [x + 6, y + 6],
            [x + 58, y + 6],
          ],
          [
            [x - 42, y - 4],
            [x - 18, y - 4],
            [x - 4, y - 18],
            [x + 22, y - 18],
          ],
        ];

        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        traces.forEach((pts, tIdx) => {
          ctx.beginPath();
          pts.forEach(([px, py], i) => {
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();

          // Circular terminal pads at ends
          const first = pts[0];
          const last = pts[pts.length - 1];
          [first, last].forEach(([px, py]) => {
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fillStyle = "#0B1626";
            ctx.fill();
            ctx.stroke();
          });

          // Glowing signal micro-pulse traveling along trace when energized
          if (boostNorm > 0.08 && !prefersReducedMotion) {
            const totalSegs = pts.length - 1;
            const localT = (pcbPulseT + tIdx * 0.33) % 1;
            const scaled = localT * totalSegs;
            const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
            const segFrac = scaled - segIdx;
            const [ax, ay] = pts[segIdx];
            const [bx, by] = pts[segIdx + 1];
            const sx = ax + (bx - ax) * segFrac;
            const sy = ay + (by - ay) * segFrac;

            const pulseAlpha = Math.min(0.95, 0.35 + boostNorm * 0.6);
            ctx.save();
            ctx.fillStyle = `rgba(125, 211, 252, ${pulseAlpha.toFixed(3)})`;
            ctx.shadowColor = "rgba(56, 189, 248, 0.9)";
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        });

        ctx.restore();
      }

      // 4. MECHANICAL ENGINEERING: Two Interlocking Toothed Gears (bottom-left)
      {
        const { x, y } = centers.mechanical;
        const alpha = motifs.mechanical.energy;

        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.15;

        // Primary larger gear (12 teeth)
        drawGear(ctx, x, y, 28, 22.5, 12, gearAngle);

        // Secondary interlocking gear (8 teeth, counter-rotating at 12/8 = 1.5x)
        const meshDist = 25.2 + 17.5;
        const meshAngle = -Math.PI * 0.22;
        const g2x = x + Math.cos(meshAngle) * meshDist;
        const g2y = y + Math.sin(meshAngle) * meshDist;
        drawGear(
          ctx,
          g2x,
          g2y,
          19.5,
          15,
          8,
          -gearAngle * 1.5 + Math.PI / 8
        );

        ctx.restore();
      }

      // CLICK CALIBRATION RIPPLES (dashed ring + 80deg solid arc + 8 radial ticks)
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const elapsed = now - r.startTime;
        if (elapsed >= r.duration) {
          ripples.splice(i, 1);
          continue;
        }
        const p = elapsed / r.duration;
        const easeOut = 1 - Math.pow(1 - p, 3);
        const radius = 14 + easeOut * r.maxRadius;
        const alpha = (1 - p) * 0.72;

        ctx.save();
        ctx.translate(r.x, r.y);

        // Dashed outer calibration ring
        ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.75).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Solid 80° arc highlight
        const arcStart = -Math.PI * 0.35 + p * 0.7;
        const arcSpan = (80 * Math.PI) / 180;
        ctx.strokeStyle = `rgba(125, 211, 252, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, radius, arcStart, arcStart + arcSpan);
        ctx.stroke();

        // 8 radial compass tick marks
        ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 1;
        for (let t = 0; t < 8; t++) {
          const ta = (t * Math.PI) / 4;
          const rIn = Math.max(0, radius - 5);
          const rOut = radius + 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ta) * rIn, Math.sin(ta) * rIn);
          ctx.lineTo(Math.cos(ta) * rOut, Math.sin(ta) * rOut);
          ctx.stroke();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      leftPanel.removeEventListener("pointermove", onPointerMove);
      leftPanel.removeEventListener("pointerleave", onPointerLeave);
      leftPanel.removeEventListener("click", onPanelClick);
    };
  }, []);

  // Right-panel spring-lerped micro-parallax & cursor-following golden sunlight sheen
  useEffect(() => {
    const rightPanel = rightPanelRef.current;
    const parallaxEl = parallaxRef.current;
    const sheenEl = sheenRef.current;
    if (!rightPanel || !parallaxEl) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReducedMotion || isCoarsePointer) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let isHovered = false;

    const onPointerMove = (e: PointerEvent) => {
      const rect = rightPanel.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetX = -nx * 14; // ±7px
      targetY = -ny * 14;
      isHovered = true;

      if (sheenEl) {
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        sheenEl.style.opacity = "1";
        sheenEl.style.background = `radial-gradient(280px circle at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(255, 226, 156, 0.38), transparent 70%)`;
      }
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      isHovered = false;
      if (sheenEl) {
        sheenEl.style.opacity = "0";
      }
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.1;
      currentY += (targetY - currentY) * 0.1;

      if (
        isHovered ||
        Math.abs(currentX) > 0.02 ||
        Math.abs(currentY) > 0.02
      ) {
        parallaxEl.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(1.03)`;
      } else {
        parallaxEl.style.transform = "translate3d(0px, 0px, 0) scale(1.03)";
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rightPanel.addEventListener("pointermove", onPointerMove);
    rightPanel.addEventListener("pointerleave", onPointerLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      rightPanel.removeEventListener("pointermove", onPointerMove);
      rightPanel.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const handleScrollToDepartments = () => {
    const el = document.getElementById("departments");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      ref={heroRef}
      aria-label={`${institution.name} overview`}
      className="relative w-full rounded-[28px] overflow-hidden border border-white/12 shadow-[0_26px_58px_-20px_rgba(15,23,42,0.28)]"
      style={{
        background: "linear-gradient(135deg, #0F1C2E 0%, #09121F 100%)",
      }}
    >
      <style>{`
        @keyframes hero-curtain-wipe {
          0% {
            clip-path: polygon(100% 0, 100% 0, 100% 100%, 80% 100%);
            transform: scale(1.07);
          }
          100% {
            clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%);
            transform: scale(1);
          }
        }
        .hero-curtain-reveal {
          animation: hero-curtain-wipe 680ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-curtain-reveal {
            animation: none;
          }
        }
      `}</style>

      {/* Subtle Full-Cover SVG Micro-Grain Fractal Noise Overlay */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.05] z-30"
      >
        <filter id="institution-hero-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect
          width="100%"
          height="100%"
          filter="url(#institution-hero-grain)"
        />
      </svg>

      {/* Strictly Side-by-Side 52% / 48% Architectural Split Grid */}
      <div className="grid grid-cols-1 md:grid-cols-[52%_48%] min-h-[460px]">
        {/* LEFT PANEL */}
        <div
          ref={leftPanelRef}
          className="p-6 sm:p-9 lg:pl-10 lg:pr-9 flex flex-col justify-between relative overflow-hidden cursor-crosshair"
        >
          {/* Kinetic Engineering Blueprints Canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none z-0"
          />

          {/* Cross-Section Department Highlight Pill (Top-Right) */}
          {highlightedDeptKey && highlightedDeptName && (
            <div
              role="status"
              aria-live="polite"
              className="absolute top-5 right-5 z-20 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/15 text-[11px] font-medium text-slate-200 shadow-lg pointer-events-none"
            >
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0"
              />
              <span>Highlighting: {highlightedDeptName} Motif</span>
            </div>
          )}

          {/* Top Content Block */}
          <div className="relative z-10">
            {/* Top Accreditation Pills */}
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <span className="bg-white/10 border border-white/16 text-slate-200 rounded-full px-3 py-1 text-xs font-semibold">
                BTEUP, Lucknow
              </span>
              <span className="bg-emerald-500/18 border border-emerald-400/28 text-emerald-300 rounded-full px-3 py-1 text-xs font-semibold">
                AICTE Approved
              </span>
              <span className="bg-white/10 border border-white/16 text-slate-200 rounded-full px-3 py-1 text-xs font-semibold font-mono tabular-nums">
                Est. {institution.estYear}
              </span>
            </div>

            {/* Headline */}
            <h1
              className="text-slate-50 font-extrabold tracking-[-0.03em] leading-[1.1]"
              style={{ fontSize: "clamp(1.65rem, 2.5vw, 2.38rem)" }}
            >
              {institution.name}
            </h1>

            {/* Subtitle */}
            <p className="text-slate-300 text-sm sm:text-[15px] leading-relaxed max-w-lg mt-3.5">
              {institution.description}
            </p>

            {/* Magnetic Tactile CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 mt-7">
              <MagneticWrapper>
                <button
                  type="button"
                  onClick={handleScrollToDepartments}
                  className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 text-slate-900 rounded-full px-5 py-2.5 text-sm font-semibold shadow-sm transition-colors duration-150 cursor-pointer"
                >
                  <span>Explore Departments</span>
                  <ArrowDown className="w-4 h-4" />
                </button>
              </MagneticWrapper>

              <MagneticWrapper>
                <Link
                  href={institution.directoryHref}
                  className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/18 border border-white/22 text-slate-50 backdrop-blur-sm rounded-full px-5 py-2.5 text-sm font-semibold transition-colors duration-150 no-underline"
                >
                  <span>Campus Alumni Directory</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </MagneticWrapper>
            </div>
          </div>

          {/* Bottom Micro-Footer Bar */}
          <div className="relative z-10 border-t border-white/12 pt-3.5 mt-8 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400">
              Move cursor to illuminate engineering motifs • Click for pulse
            </span>
            <span className="font-mono text-[11px] text-slate-400/85">
              DTE • UTTAR PRADESH
            </span>
          </div>
        </div>

        {/* RIGHT PANEL: Edge-to-Edge Campus Photo */}
        <div
          ref={rightPanelRef}
          className="relative order-first md:order-none h-[260px] md:h-auto w-full overflow-hidden bg-[#0B1626]"
        >
          {/* Architectural Curtain Wipe Wrapper keyed on institution.id */}
          <div
            key={institution.id}
            className="hero-curtain-reveal absolute inset-0 w-full h-full"
          >
            {/* Spring-Lerped Micro-Parallax Wrapper */}
            <div
              ref={parallaxRef}
              className="absolute inset-0 w-full h-full will-change-transform"
              style={{ transform: "translate3d(0px, 0px, 0) scale(1.03)" }}
            >
              <img
                src={institution.campusImage}
                alt={`${institution.name} campus`}
                className="w-full h-full object-cover object-center select-none"
              />
            </div>

            {/* Golden-Hour Atmospheric Tint Overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(125deg, rgba(251,146,60,0.16) 0%, rgba(245,158,11,0.08) 48%, rgba(15,23,42,0.14) 100%)",
              }}
            />

            {/* Cursor-Following Golden Sunlight Sheen */}
            <div
              ref={sheenRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-soft-light opacity-0 transition-opacity duration-300"
            />
          </div>

          {/* Feathered Blend Seam — Desktop (left edge dissolving into #0B1626) */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                "linear-gradient(90deg, #0B1626 0%, rgba(11,22,38,0.76) 10%, rgba(11,22,38,0.22) 24%, transparent 40%)",
            }}
          />

          {/* Feathered Blend Seam — Mobile (bottom-to-top fade into #0B1626) */}
          <div
            aria-hidden="true"
            className="md:hidden pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                "linear-gradient(0deg, #0B1626 0%, rgba(11,22,38,0.76) 18%, rgba(11,22,38,0.22) 38%, transparent 60%)",
            }}
          />

          {/* Bottom-Left Frosted Location Badge */}
          <div className="absolute bottom-4 left-4 z-20">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/65 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-slate-100 tracking-wide shadow-md">
              <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span className="font-mono">Code {institution.code}</span>
              <span aria-hidden="true" className="opacity-50">
                •
              </span>
              <span>{institution.locationLabel}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
