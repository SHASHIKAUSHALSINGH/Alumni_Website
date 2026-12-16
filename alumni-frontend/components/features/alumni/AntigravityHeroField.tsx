"use client";

import { useEffect, useRef } from 'react';

interface DotParticle {
  bx: number;
  by: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  phase: number;
  color: string;
}

const DOT_PALETTE = ['#2563EB', '#0D9488', '#F59E0B', '#F43F5E', '#4F46E5'];

export interface AntigravityHeroFieldProps {
  motionEnabled?: boolean;
}

/**
 * Interactive 3D Antigravity dot matrix canvas for the directory hero header.
 */
export default function AntigravityHeroField({
  motionEnabled = true,
}: AntigravityHeroFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionRef = useRef(motionEnabled);

  useEffect(() => {
    motionRef.current = motionEnabled;
  }, [motionEnabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const heroEl = canvas.parentElement;
    let dots: DotParticle[] = [];
    let width = 0;
    let height = 0;
    let time = 0;
    let rafId = 0;
    const mouse = { x: -9999, y: -9999, active: false };

    const initDots = () => {
      dots = [];
      const spacing = width < 640 ? 28 : 26;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const bx = c * spacing;
          const by = r * spacing;
          dots.push({
            bx,
            by,
            x: bx,
            y: by,
            vx: 0,
            vy: 0,
            z: 0,
            vz: 0,
            phase: c * 0.28 + r * 0.35,
            color: DOT_PALETTE[(c + r) % DOT_PALETTE.length],
          });
        }
      }
    };

    const resize = () => {
      if (!heroEl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = heroEl.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initDots();
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const onMouseLeave = () => {
      mouse.active = false;
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      time += 0.018;

      const radius = 155;
      const motionOn = motionRef.current;

      for (let i = 0; i < dots.length; i += 1) {
        const d = dots[i];
        const waveZ = motionOn ? Math.sin(time + d.phase) * 0.35 : 0;
        let targetX = d.bx;
        let targetY = d.by + (motionOn ? Math.cos(time * 0.8 + d.phase) * 1.4 : 0);
        let targetZ = waveZ;
        let proximity = 0;

        if (motionOn && mouse.active) {
          const dx = d.bx - mouse.x;
          const dy = d.by - mouse.y;
          const dist = Math.hypot(dx, dy);

          if (dist < radius && dist > 0.001) {
            const force = Math.pow(1 - dist / radius, 1.8);
            proximity = force;
            const angle = Math.atan2(dy, dx);
            const push = force * 24;
            targetX += Math.cos(angle) * push - Math.sin(angle) * force * 6;
            targetY += Math.sin(angle) * push + Math.cos(angle) * force * 6;
            targetZ += force * 1.85;
          }
        }

        d.vx = (d.vx + (targetX - d.x) * 0.14) * 0.78;
        d.vy = (d.vy + (targetY - d.y) * 0.14) * 0.78;
        d.vz = (d.vz + (targetZ - d.z) * 0.14) * 0.78;

        d.x += d.vx;
        d.y += d.vy;
        d.z += d.vz;

        const scale = Math.max(0.65, 1 + d.z * 0.68);
        const dotRadius = 1.35 * scale;

        if (proximity > 0.08) {
          ctx.fillStyle = d.color;
          ctx.globalAlpha = Math.min(0.92, 0.26 + proximity * 0.72);
        } else {
          ctx.fillStyle = '#CBD5E1';
          ctx.globalAlpha = 0.42 + Math.max(0, d.z) * 0.18;
        }

        ctx.beginPath();
        ctx.arc(d.x, d.y, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('resize', resize);
    heroEl?.addEventListener('mousemove', onMouseMove);
    heroEl?.addEventListener('mouseleave', onMouseLeave);

    resize();
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      heroEl?.removeEventListener('mousemove', onMouseMove);
      heroEl?.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
