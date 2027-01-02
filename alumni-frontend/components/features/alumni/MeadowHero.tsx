"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const ROTATING_WORDS = ["batchmates", "seniors", "mentors", "juniors"] as const;

type FlowerType =
  | "cosmos"
  | "marigold"
  | "orangeCosmos"
  | "daisy"
  | "aster"
  | "bellflower"
  | "forgetMeNot"
  | "dandelion"
  | "babysBreath";

interface FlowerSpec {
  type: FlowerType;
  petal: string;
  center: string;
  petals: number;
}

interface Flower extends FlowerSpec {
  baseX: number;
  baseY: number;
  stemLen: number;
  headSize: number;
  angle: number;
  restAngle: number;
  vel: number;
  stiffness: number;
  damping: number;
  phase: number;
  depth: number;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
}

interface Hill {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  c1: string;
  c2: string;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

const FLOWER_PALETTE: FlowerSpec[] = [
  { type: "cosmos", petal: "#f4a7c6", center: "#5c2f3f", petals: 8 },
  { type: "cosmos", petal: "#e85499", center: "#f7c948", petals: 8 },
  { type: "marigold", petal: "#f6b71d", center: "#783f04", petals: 14 },
  { type: "orangeCosmos", petal: "#f97316", center: "#7c2d12", petals: 9 },
  { type: "daisy", petal: "#ffffff", center: "#f4b41a", petals: 14 },
  { type: "aster", petal: "#c084fc", center: "#facc15", petals: 16 },
  { type: "bellflower", petal: "#a78bfa", center: "#5b21b6", petals: 5 },
  { type: "forgetMeNot", petal: "#60a5fa", center: "#fde047", petals: 5 },
  { type: "dandelion", petal: "#f8fafc", center: "#cbd5e1", petals: 18 },
  { type: "babysBreath", petal: "#ffffff", center: "#e2e8f0", petals: 6 },
];

const CLOUD_PUFFS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0, 42],
  [38, -14, 52],
  [82, -4, 40],
  [112, 16, 32],
  [-32, 14, 30],
  [24, 18, 44],
  [66, 20, 38],
];

const rand = (min: number, max: number) => min + Math.random() * (max - min);

export default function MeadowHero() {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [wordIndex, setWordIndex] = useState(0);

  // Rotate headline word every 2.8 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  // Interactive HTML5 Canvas 2D Wildflower Meadow Animation
  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    if (!hero || !canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    const context = ctx;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let time = 0;

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      active: false,
    };

    let clouds: Cloud[] = [];
    let hills: Hill[] = [];
    let flowers: Flower[] = [];
    let motes: Mote[] = [];

    const buildScene = () => {
      if (width <= 0 || height <= 0) return;

      // 1. Drifting clouds
      clouds = [
        { x: width * 0.12, y: height * 0.24, scale: 0.78, speed: 0.08, alpha: 0.76 },
        { x: width * 0.56, y: height * 0.2, scale: 0.95, speed: 0.06, alpha: 0.72 },
        { x: width * 0.84, y: height * 0.26, scale: 1.15, speed: 0.05, alpha: 0.84 },
      ];

      // 2. Proportionally scaled mossy hills (bottom ~22–28% of compact hero)
      hills = [
        { cx: width * 0.12, cy: height * 1.04, rx: width * 0.24, ry: height * 0.22, c1: "#95b93a", c2: "#3b5e18" },
        { cx: width * 0.5, cy: height * 1.04, rx: width * 0.3, ry: height * 0.24, c1: "#a7cc3e", c2: "#3d6218" },
        { cx: width * 0.88, cy: height * 1.05, rx: width * 0.28, ry: height * 0.23, c1: "#8eb334", c2: "#325214" },
        { cx: width * 0.3, cy: height * 1.06, rx: width * 0.2, ry: height * 0.18, c1: "#b4d648", c2: "#456b1c" },
        { cx: width * 0.72, cy: height * 1.07, rx: width * 0.22, ry: height * 0.17, c1: "#7ea12c", c2: "#2b4712" },
      ];

      // 3. Wildflowers (30+ stems): short in center zone so text stays crystal clear, taller on left/right to frame it
      const count = Math.max(32, Math.floor(width / 32));
      flowers = [];
      for (let i = 0; i < count; i++) {
        const spec = FLOWER_PALETTE[i % FLOWER_PALETTE.length];
        const xNorm = (i + rand(0.15, 0.85)) / count;
        const baseX = xNorm * width;
        const isCenterZone = xNorm >= 0.28 && xNorm <= 0.72;

        const hillLift = Math.sin(xNorm * Math.PI) * height * 0.08;
        const baseY = height - rand(10, 30) - hillLift * 0.6;

        const stemLen = isCenterZone
          ? rand(height * 0.14, height * 0.26)
          : rand(height * 0.36, height * 0.62);

        const baseHeadSize =
          spec.type === "forgetMeNot" || spec.type === "babysBreath"
            ? rand(7, 11)
            : rand(14, 24);
        const headSize = isCenterZone ? baseHeadSize * 0.82 : baseHeadSize;

        flowers.push({
          ...spec,
          baseX,
          baseY,
          stemLen,
          headSize,
          angle: rand(-0.16, 0.16),
          restAngle: rand(-0.14, 0.14),
          vel: 0,
          stiffness: rand(0.022, 0.042),
          damping: rand(0.87, 0.92),
          phase: rand(0, Math.PI * 2),
          depth: rand(0.65, 1.15),
        });
      }
      flowers.sort((a, b) => b.stemLen - a.stemLen);

      // 4. Floating pollen motes
      motes = Array.from({ length: 24 }, () => ({
        x: rand(0, width),
        y: rand(0, height),
        r: rand(1.1, 2.4),
        vx: rand(0.15, 0.45),
        vy: rand(-0.15, 0.15),
        alpha: rand(0.25, 0.7),
      }));
    };

    const resize = () => {
      const rect = hero.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildScene();
    };

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const nx = clientX - rect.left;
      const ny = clientY - rect.top;
      if (pointer.active) {
        pointer.vx = Math.max(-35, Math.min(35, nx - pointer.x));
        pointer.vy = Math.max(-35, Math.min(35, ny - pointer.y));
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
    };

    const onMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY);
    const onMouseLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onTouchEnd = () => {
      pointer.active = false;
    };

    hero.addEventListener("mousemove", onMouseMove);
    hero.addEventListener("mouseleave", onMouseLeave);
    hero.addEventListener("touchmove", onTouchMove, { passive: true });
    hero.addEventListener("touchend", onTouchEnd);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => resize());
      resizeObserver.observe(hero);
    } else {
      window.addEventListener("resize", resize);
    }

    const drawSky = () => {
      const skyGrad = context.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, "#0b57d0");
      skyGrad.addColorStop(0.55, "#257bf4");
      skyGrad.addColorStop(1, "#79c2fa");
      context.fillStyle = skyGrad;
      context.fillRect(0, 0, width, height);
    };

    const drawCloud = (c: Cloud) => {
      context.save();
      context.translate(c.x, c.y);
      context.scale(c.scale, c.scale);
      context.fillStyle = `rgba(255, 255, 255, ${c.alpha})`;
      context.beginPath();
      for (const [px, py, r] of CLOUD_PUFFS) {
        context.moveTo(px + r, py);
        context.arc(px, py, r, 0, Math.PI * 2);
      }
      context.fill();
      context.restore();
    };

    const drawHills = () => {
      for (const h of hills) {
        const grad = context.createRadialGradient(
          h.cx - h.rx * 0.15,
          h.cy - h.ry * 0.75,
          h.ry * 0.1,
          h.cx,
          h.cy,
          h.rx
        );
        grad.addColorStop(0, h.c1);
        grad.addColorStop(1, h.c2);

        context.save();
        context.fillStyle = grad;
        context.beginPath();
        context.ellipse(h.cx, h.cy, h.rx, h.ry, 0, Math.PI, 0, false);
        context.closePath();
        context.fill();
        context.restore();
      }
    };

    const drawFlowerHead = (f: Flower, tipX: number, tipY: number, tilt: number) => {
      context.save();
      context.translate(tipX, tipY);
      context.rotate(tilt);

      const s = f.headSize;

      if (f.type === "dandelion") {
        const grad = context.createRadialGradient(0, 0, 2, 0, 0, s);
        grad.addColorStop(0, "rgba(255,255,255,0.95)");
        grad.addColorStop(0.7, "rgba(241,245,249,0.6)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        context.fillStyle = grad;
        context.beginPath();
        context.arc(0, 0, s, 0, Math.PI * 2);
        context.fill();
        context.restore();
        return;
      }

      if (f.type === "babysBreath") {
        const offsets: ReadonlyArray<readonly [number, number]> = [
          [-s * 0.8, -s * 0.3],
          [s * 0.7, -s * 0.5],
          [0, -s * 0.9],
          [-s * 0.4, s * 0.5],
          [s * 0.6, s * 0.4],
          [0, 0],
        ];
        context.fillStyle = "rgba(255, 255, 255, 0.92)";
        for (const [ox, oy] of offsets) {
          context.beginPath();
          context.arc(ox, oy, 3, 0, Math.PI * 2);
          context.fill();
        }
        context.restore();
        return;
      }

      if (f.type === "bellflower") {
        context.fillStyle = f.petal;
        context.beginPath();
        context.moveTo(0, -s * 0.4);
        context.quadraticCurveTo(s * 0.85, s * 0.2, s * 0.75, s * 0.9);
        context.lineTo(0, s * 0.65);
        context.lineTo(-s * 0.75, s * 0.9);
        context.quadraticCurveTo(-s * 0.85, s * 0.2, 0, -s * 0.4);
        context.fill();
        context.restore();
        return;
      }

      const petalCount = f.petals;
      for (let i = 0; i < petalCount; i++) {
        context.save();
        context.rotate((i * Math.PI * 2) / petalCount);
        context.fillStyle = f.petal;
        context.beginPath();
        context.ellipse(0, -s * 0.58, s * 0.24, s * 0.5, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      context.fillStyle = f.center;
      context.beginPath();
      context.arc(0, 0, s * 0.28, 0, Math.PI * 2);
      context.fill();

      context.restore();
    };

    const animate = () => {
      time += 0.016;
      if (width > 0 && height > 0) {
        drawSky();

        for (const c of clouds) {
          c.x += c.speed;
          if (c.x - 160 * c.scale > width) c.x = -180 * c.scale;
          drawCloud(c);
        }

        for (const f of flowers) {
          const breeze =
            Math.sin(time * 1.35 + f.phase + f.baseX * 0.005) * 0.09 +
            Math.sin(time * 2.6 + f.phase) * 0.025;
          const targetAngle = f.restAngle + breeze;

          const tipX = f.baseX + Math.sin(f.angle) * f.stemLen;
          const tipY = f.baseY - Math.cos(f.angle) * f.stemLen;

          if (pointer.active) {
            const dx = tipX - pointer.x;
            const dy = tipY - pointer.y;
            const dist = Math.hypot(dx, dy);
            const radius = 155;
            if (dist < radius) {
              const falloff = Math.pow(1 - dist / radius, 2);
              const pushFromVel = pointer.vx * 0.0038 * falloff;
              const pushAway = (dx >= 0 ? 1 : -1) * 0.018 * falloff;
              f.vel += pushFromVel + pushAway;
            }
          }

          const force = (targetAngle - f.angle) * f.stiffness;
          f.vel = (f.vel + force) * f.damping;
          f.angle = Math.max(-0.95, Math.min(0.95, f.angle + f.vel));

          const newTipX = f.baseX + Math.sin(f.angle) * f.stemLen;
          const newTipY = f.baseY - Math.cos(f.angle) * f.stemLen;
          const ctrlX = f.baseX + Math.sin(f.angle * 0.45) * (f.stemLen * 0.55);
          const ctrlY = f.baseY - Math.cos(f.angle * 0.45) * (f.stemLen * 0.55);

          context.strokeStyle = "#3c7c2c";
          context.lineWidth = Math.max(1.3, f.headSize * 0.09);
          context.lineCap = "round";
          context.beginPath();
          context.moveTo(f.baseX, f.baseY);
          context.quadraticCurveTo(ctrlX, ctrlY, newTipX, newTipY);
          context.stroke();

          drawFlowerHead(f, newTipX, newTipY, f.angle * 0.85);
        }

        drawHills();

        for (const m of motes) {
          m.x += m.vx + Math.sin(time + m.y * 0.02) * 0.15;
          m.y += m.vy;
          if (m.x > width + 10) m.x = -10;
          if (m.y < -10) m.y = height + 10;
          if (m.y > height + 10) m.y = -10;

          context.fillStyle = `rgba(255, 255, 230, ${m.alpha})`;
          context.beginPath();
          context.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          context.fill();
        }

        pointer.vx *= 0.85;
        pointer.vy *= 0.85;
      }

      rafId = window.requestAnimationFrame(animate);
    };

    resize();
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      hero.removeEventListener("mousemove", onMouseMove);
      hero.removeEventListener("mouseleave", onMouseLeave);
      hero.removeEventListener("touchmove", onTouchMove);
      hero.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  const activeWord = ROTATING_WORDS[wordIndex];

  return (
    <section
      ref={heroRef}
      className="relative -mt-[66px] w-full min-h-[280px] md:min-h-[320px] overflow-hidden flex flex-col justify-center bg-gradient-to-b from-[#0b57d0] via-[#257bf4] to-[#79c2fa] border-b border-black/[0.08]"
      data-purpose="directory-meadow-hero"
    >
      {/* Full-bleed Interactive Wildflower Meadow Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full block z-[1]"
      />

      {/* Subtle Radial Dark-Blue Readability Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(8, 35, 92, 0.28) 0%, rgba(8, 35, 92, 0.08) 60%, transparent 100%)",
        }}
      />

      {/* Compact Upper-Middle Sky Copy (framed cleanly by edge wildflowers) */}
      <div className="relative z-10 w-full max-w-2xl mx-auto px-6 pt-24 pb-16 md:pt-28 md:pb-20 text-center flex flex-col items-center pointer-events-none">
        <h1 className="text-3xl sm:text-4xl md:text-[2.6rem] font-extrabold tracking-tight text-white leading-[1.18] drop-shadow-[0_2px_18px_rgba(10,36,99,0.4)] mb-3">
          <span>Reconnect with your </span>
          <span className="inline-flex items-baseline justify-center min-w-[9.5ch]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={activeWord}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }
                }
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="inline-block text-amber-200 border-b-2 border-amber-200/75 pb-0.5"
              >
                {activeWord}
              </motion.span>
            </AnimatePresence>
            <span className="text-white">.</span>
          </span>
        </h1>

        <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-xl drop-shadow-[0_1px_10px_rgba(10,36,99,0.4)]">
          Explore verified graduates from Savitri Bai Phule GP and GP
          Bhilihili—building careers across India and beyond.
        </p>
      </div>
    </section>
  );
}
