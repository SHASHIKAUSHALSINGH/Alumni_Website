"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  GraduationCap,
  Building2,
  MapPin,
  Linkedin,
  ArrowRight,
} from "lucide-react";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";

export interface AlumniCardData {
  id?: string;
  _id?: string;
  publicId?: string;
  name: string;
  batch?: string | number;
  department?: string;
  branch?: string;
  role?: string;
  jobTitle?: string;
  company?: string;
  companyName?: string;
  location?: string;
  currentLocation?: string;
  photo?: string;
  photoUrl?: string;
  image?: string;
  fallbackImage?: string;
  linkedin?: string;
  linkedinProfile?: string;
  profileUrl?: string;
  objectPosition?: string;
  capColor?: string;
  deptBadgeClass?: string;
}

export interface AlumniCardProps {
  alumni: AlumniCardData;
  index?: number;
  className?: string;
  motionEnabled?: boolean;
}

function getHaloAccentColor(dept: string = '') {
  const d = dept.toLowerCase();
  if (d.includes('civil')) return '#2563EB';
  if (d.includes('mechanical')) return '#9333EA';
  if (d.includes('electronic') || d.includes('comm')) return '#EC4899';
  if (d.includes('computer') || d.includes('it') || d.includes('software')) return '#059669';
  return '#4F46E5';
}

function getDepartmentStyles(dept: string = "") {
  const d = dept.toLowerCase();
  if (d.includes("civil")) {
    return {
      badgeClass: "bg-blue-50 text-blue-600 border-blue-100",
      capColor: "text-blue-600",
    };
  }
  if (d.includes("mechanical")) {
    return {
      badgeClass: "bg-purple-50 text-purple-600 border-purple-100",
      capColor: "text-purple-600",
    };
  }
  if (d.includes("electronic") || d.includes("comm")) {
    return {
      badgeClass: "bg-pink-50 text-pink-500 border-gray-200",
      capColor: "text-pink-500",
    };
  }
  if (d.includes("computer") || d.includes("it") || d.includes("software")) {
    return {
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-100",
      capColor: "text-emerald-600",
    };
  }
  return {
    badgeClass: "bg-indigo-50 text-indigo-600 border-indigo-100",
    capColor: "text-indigo-600",
  };
}

export default function AlumniCard({
  alumni,
  index = 0,
  className = '',
  motionEnabled = true,
}: AlumniCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const haloCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const motionRef = useRef(motionEnabled);

  useEffect(() => {
    motionRef.current = motionEnabled;
  }, [motionEnabled]);

  const name = alumni.name || 'Alumni';
  const batch = alumni.batch;
  const department = alumni.department || alumni.branch || "";
  const role = alumni.role || alumni.jobTitle || "";
  const company = alumni.company || alumni.companyName || "";
  const location = alumni.location || alumni.currentLocation || "";
  const photo = alumni.image || alumni.photoUrl || alumni.photo || "";
  const fallbackPhoto =
    alumni.fallbackImage || alumni.photoUrl || alumni.photo || "";
  const rawLinkedin = (alumni.linkedin || alumni.linkedinProfile || "").trim();
  const linkedin = /^https?:\/\/\S+$/i.test(rawLinkedin) ? rawLinkedin : "";
  const identifier = alumni.publicId || alumni._id || alumni.id;
  const profileUrl =
    alumni.profileUrl ||
    (identifier
      ? `/alumni/${encodeURIComponent(String(identifier))}`
      : "/search");

  const defaultStyles = getDepartmentStyles(department);
  const badgeClass = alumni.deptBadgeClass || defaultStyles.badgeClass;
  const capColor = alumni.capColor || defaultStyles.capColor;
  const accentColor = getHaloAccentColor(department);

  useEffect(() => {
    const cardEl = cardRef.current;
    const canvas = haloCanvasRef.current;
    if (!cardEl || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 160;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = 24;
    const dots = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const baseR = 68 + (i % 3) * 4.5;
      return {
        baseAngle: angle,
        baseR,
        x: size / 2 + Math.cos(angle) * baseR,
        y: size / 2 + Math.sin(angle) * baseR,
        size: 1.15 + (i % 3) * 0.3,
        phase: i * 0.55,
      };
    });

    let hovered = false;
    const pointer = { x: size / 2, y: size / 2 };
    let progress = 0;
    let rafId: number | null = null;

    const render = (t: number) => {
      ctx.clearRect(0, 0, size, size);
      const targetP = hovered && motionRef.current ? 1 : 0;
      progress += (targetP - progress) * 0.12;

      const cx = size / 2;
      const cy = size / 2;

      for (let i = 0; i < dots.length; i += 1) {
        const d = dots[i];
        const angle =
          d.baseAngle + t * 0.00055 * (i % 2 === 0 ? 1 : -0.7) * (0.3 + progress * 1.4);
        const radialLift =
          d.baseR + progress * (4.5 + Math.sin(t * 0.004 + d.phase) * 2.2);
        let tx = cx + Math.cos(angle) * radialLift;
        let ty = cy + Math.sin(angle) * radialLift;

        if (hovered && motionRef.current) {
          const dx = tx - pointer.x;
          const dy = ty - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 30 && dist > 0.1) {
            const f = (1 - dist / 30) * 7.5;
            tx += (dx / dist) * f;
            ty += (dy / dist) * f;
          }
        }

        d.x += (tx - d.x) * 0.18;
        d.y += (ty - d.y) * 0.18;

        const depthScale = 1 + Math.sin(t * 0.003 + d.phase) * 0.35 * progress;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * depthScale, 0, Math.PI * 2);
        ctx.fillStyle = progress > 0.15 ? accentColor : '#CBD5E1';
        ctx.globalAlpha = 0.25 + progress * 0.65;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (hovered || progress > 0.02) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    };

    render(0);

    const onEnter = () => {
      hovered = true;
      if (rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };

    const onMove = (e: MouseEvent) => {
      if (!motionRef.current) return;
      const cRect = canvas.getBoundingClientRect();
      if (cRect.width > 0 && cRect.height > 0) {
        pointer.x = ((e.clientX - cRect.left) / cRect.width) * size;
        pointer.y = ((e.clientY - cRect.top) / cRect.height) * size;
      }
    };

    const onLeave = () => {
      hovered = false;
    };

    cardEl.addEventListener('mouseenter', onEnter);
    cardEl.addEventListener('mousemove', onMove);
    cardEl.addEventListener('mouseleave', onLeave);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      cardEl.removeEventListener('mouseenter', onEnter);
      cardEl.removeEventListener('mousemove', onMove);
      cardEl.removeEventListener('mouseleave', onLeave);
    };
  }, [accentColor]);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3) }}
      viewport={{ once: true }}
      className={`bg-white rounded-3xl overflow-hidden border border-gray-200/80 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group ${className}`}
    >
      {/* Top Section with Circular Border Photo + subtle 3D dot halo */}
      <div className="pt-8 pb-2 px-6 flex justify-center">
        <div className="relative isolate flex items-center justify-center">
          <canvas
            ref={haloCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 w-[calc(100%+32px)] h-[calc(100%+32px)] z-0 opacity-75 group-hover:opacity-100 transition-opacity duration-250"
          />
          <div className="relative z-10 w-32 h-32 rounded-full p-1 bg-gradient-to-tr from-blue-500 via-indigo-500 to-purple-600 shadow-md group-hover:scale-105 transition-transform duration-300">
            <div className="w-full h-full rounded-full overflow-hidden bg-gray-100 border-2 border-white flex items-center justify-center">
              {photo ? (
                <ImageWithFallback
                  src={photo}
                  fallbackSrc={fallbackPhoto}
                  alt={name}
                  className={`w-full h-full object-cover ${alumni.objectPosition || 'object-center'}`}
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white text-3xl font-bold">
                  {name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="p-6 pt-2 flex-1 flex flex-col justify-between text-center items-center">
        <div className="w-full flex flex-col items-center">
          {/* Badges */}
          <div className="mb-3">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {batch && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                  <GraduationCap className={`w-3.5 h-3.5 ${capColor}`} />
                  Batch of {batch}
                </span>
              )}
              {department && (
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeClass}`}
                >
                  {department}
                </span>
              )}
            </div>
          </div>

          {/* Name */}
          <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors mb-1 text-center line-clamp-1">
            {name}
          </h3>

          {/* Designation & Organization */}
          <div className="space-y-0.5 text-sm text-center">
            {role && (
              <p className="text-gray-700 font-medium line-clamp-1">{role}</p>
            )}
            {company ? (
              <p className="text-blue-600 font-semibold flex items-center justify-center gap-1.5 line-clamp-1">
                <Building2 className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                <span>{company}</span>
              </p>
            ) : location ? (
              <p className="text-gray-500 font-medium flex items-center justify-center gap-1.5 text-xs line-clamp-1">
                <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                <span>{location}</span>
              </p>
            ) : null}
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6 pt-5 border-t border-gray-100 flex items-center gap-2 w-full">
          {linkedin ? (
            <>
              <a
                href={linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white transition-colors duration-200 py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 group/btn no-underline"
              >
                <Linkedin className="w-4 h-4" />
                <span>Connect on LinkedIn</span>
              </a>
              <Link
                href={profileUrl}
                className="p-2.5 rounded-xl border border-gray-200 text-gray-500 hover:text-blue-600 hover:bg-gray-50 transition-colors flex items-center justify-center no-underline"
                title="View Profile"
              >
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <Link
              href={profileUrl}
              className="w-full bg-gray-50 hover:bg-blue-50 text-gray-700 hover:text-blue-600 border border-gray-200 transition-colors duration-200 py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 no-underline"
            >
              <span>View Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}
