"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Users } from "lucide-react";
import type { WebsiteSettingsData } from "@/types";
import { HOME_MOTION_TRANSITION } from "./homeHelpers";

interface HeroSearchZoneProps {
  hero?: WebsiteSettingsData["hero"];
}

export default function HeroSearchZone({ hero }: HeroSearchZoneProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      className="relative -mt-[66px] w-full overflow-hidden"
      data-purpose="hero-banner"
    >
      <div className="relative min-h-[580px] lg:min-h-[640px] flex flex-col justify-end pt-28 pb-12 md:pb-16">
        <img
          src="/images/Gemini_Generated_Image_cd4c31d6a05bb881.png"
          alt="Savitri Bai Phule Government Polytechnic, Azamgarh campus"
          className="absolute inset-0 w-full h-full object-cover object-top"
        />

        {/* Directional scrim: darkens left/bottom text zone while keeping the flag & right side bright */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/85 via-slate-950/55 to-slate-950/20 md:bg-gradient-to-r md:from-slate-950/80 md:via-slate-950/45 md:to-transparent"
        />

        {/* Soft bottom fade into #E6F0F8 so the hero blends naturally into the light tinted section */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-32 sm:h-40 bg-gradient-to-t from-[#E6F0F8] via-[#E6F0F8]/40 to-transparent pointer-events-none z-10"
        />

        <motion.div
          className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 w-full"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={HOME_MOTION_TRANSITION}
        >
          <div className="max-w-xl text-left">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12] mb-3.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              {hero?.headline || "Connecting Alumni. Sustaining Excellence."}
            </h1>

            <p className="text-sm sm:text-base text-white/90 leading-relaxed mb-7 max-w-lg drop-shadow-sm">
              {hero?.subheadline ||
                "Connecting graduates of Savitri Bai Phule Government Polytechnic, Azamgarh and Government Polytechnic Bhilihili, Azamgarh across engineering, industry, and public service."}
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-slate-100 text-slate-950 font-semibold text-sm shadow-md transition-colors no-underline"
              >
                <span>{hero?.primaryCtaText || "Join Us"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/search"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-950/55 hover:bg-slate-950/75 backdrop-blur-md border border-white/30 text-white font-medium text-sm transition no-underline"
              >
                <Users className="w-4 h-4" />
                <span>{hero?.secondaryCtaText || "Search Alumni"}</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
