"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, MapPin } from "lucide-react";
import { HOME_MOTION_TRANSITION, HOME_VIEWPORT } from "./homeHelpers";

interface CampusesSectionProps {
  visible?: boolean;
}

export default function CampusesSection({
  visible = true,
}: CampusesSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!visible) {
    return null;
  }

  return (
    <section
      className="py-12 sm:py-16"
      data-purpose="polytechnic-campuses"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Our Polytechnic Campuses
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            Explore institutional profiles, academic departments, faculty, and
            alumni communities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Savitri Bai Phule Government Polytechnic, Azamgarh */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={HOME_MOTION_TRANSITION}
            viewport={HOME_VIEWPORT}
          >
            <Link
              href="/institution/sbp-azamgarh"
              className="group h-full bg-white rounded-3xl border border-black/[0.08] overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col no-underline"
            >
              <div className="relative h-44 overflow-hidden bg-[#1C2117]">
                <img
                  src="/images/Gemini_Generated_Image_cd4c31d6a05bb881.png"
                  alt="Savitri Bai Phule Government Polytechnic, Azamgarh campus"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent pointer-events-none"
                />
                <span className="absolute top-4 left-4 inline-flex items-center px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-semibold tracking-[0.08em] uppercase text-[#1C2117]">
                  EST. 1963 • CODE 4411
                </span>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#1C2117] group-hover:text-[#313607] transition-colors mb-2">
                    Savitri Bai Phule Government Polytechnic, Azamgarh
                  </h3>
                  <p className="text-sm text-black/65 leading-relaxed">
                    Founded in 1963, offering AICTE-approved diploma programs in
                    Civil, Electrical, Electronics, and Mechanical Engineering.
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-black/[0.06] flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-black/60">
                    <MapPin className="w-3.5 h-3.5 text-[#313607] shrink-0" />
                    <span>Harra Ki Chungi, Azamgarh</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#313607] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Card 2: Government Polytechnic Bhilihili, Azamgarh */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{
              ...HOME_MOTION_TRANSITION,
              delay: prefersReducedMotion ? 0 : 0.06,
            }}
            viewport={HOME_VIEWPORT}
          >
            <Link
              href="/institution/gp-bhilihili"
              className="group h-full bg-white rounded-3xl border border-black/[0.08] overflow-hidden shadow-xs hover:shadow-md transition-all duration-300 flex flex-col no-underline"
            >
              <div className="relative h-44 overflow-hidden bg-[#1C2117]">
                <img
                  src="/images/gp-bhilihili-campus.jpg"
                  alt="Government Polytechnic Bhilihili, Tarwa, Azamgarh campus"
                  className="w-full h-full object-cover object-center scale-[1.06] group-hover:scale-110 transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent pointer-events-none"
                />
                <span className="absolute top-4 left-4 inline-flex items-center px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-semibold tracking-[0.08em] uppercase text-[#1C2117]">
                  EST. 2010 • AZAMGARH
                </span>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#1C2117] group-hover:text-[#313607] transition-colors mb-2">
                    Government Polytechnic Bhilihili, Azamgarh
                  </h3>
                  <p className="text-sm text-black/65 leading-relaxed">
                    Established in 2010, preparing diploma engineers across
                    core engineering and emerging technical fields in Azamgarh.
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-black/[0.06] flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-black/60">
                    <MapPin className="w-3.5 h-3.5 text-[#313607] shrink-0" />
                    <span>Bhilihili, Tarwa, Azamgarh</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#313607] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
                </div>
              </div>
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
