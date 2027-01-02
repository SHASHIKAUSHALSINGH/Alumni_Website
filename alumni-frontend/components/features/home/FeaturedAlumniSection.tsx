"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { Alumni, Institution } from "@/types";
import AlumniCard from "@/components/common/AlumniCard";
import {
  resolveCampusSlug,
  type CampusFilterKey,
  type FeaturedAlumniItem,
} from "./homeHelpers";

interface FeaturedAlumniSectionProps {
  featuredAlumni: Alumni[];
  institutions: Institution[];
  isHomeLoading: boolean;
  homeError: string | null;
  onRetryHome: () => void;
  onSelectAlumni?: (alumnus: FeaturedAlumniItem) => void;
  visible?: boolean;
}

const CAMPUS_FILTERS: Array<{ key: CampusFilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "sbp-azamgarh", label: "SBP GP" },
  { key: "gp-bhilihili", label: "GP Bhilihili" },
];

export default function FeaturedAlumniSection({
  featuredAlumni,
  institutions,
  isHomeLoading,
  homeError,
  onRetryHome,
  visible = true,
}: FeaturedAlumniSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeCampus, setActiveCampus] = useState<CampusFilterKey>("all");

  const displayedItems = useMemo(() => {
    if (activeCampus === "all") {
      if (featuredAlumni.length > 4 && featuredAlumni.length < 8) {
        return featuredAlumni.slice(0, 4);
      }
      return featuredAlumni;
    }
    return featuredAlumni.filter(
      (item) => resolveCampusSlug(item, institutions) === activeCampus
    );
  }, [activeCampus, featuredAlumni, institutions]);

  if (!visible) {
    return null;
  }

  return (
    <section
      className="py-12 sm:py-16"
      data-purpose="featured-alumni"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header + Sliding Campus Filter Pills */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Featured Alumni
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5">
              Graduates leading across core engineering, PSUs, and technology.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter featured alumni by campus"
            className="inline-flex items-center p-1 rounded-full bg-white/85 border border-black/[0.08] shadow-2xs self-start md:self-auto"
          >
            {CAMPUS_FILTERS.map((filter) => {
              const isActive = activeCampus === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveCampus(filter.key)}
                  className={`relative px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "text-white"
                      : "text-[#1C2117]/75 hover:text-[#1C2117]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={
                        prefersReducedMotion
                          ? undefined
                          : "featured-campus-filter"
                      }
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-[#313607]"
                    />
                  )}
                  <span className="relative z-10">{filter.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading State */}
        {isHomeLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                aria-busy="true"
                className="rounded-3xl bg-white border border-black/[0.08] p-6 h-80 animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {!isHomeLoading && homeError && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10"
          >
            <p className="text-sm text-red-700 font-medium">{homeError}</p>
            <button
              type="button"
              onClick={onRetryHome}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Global Empty State */}
        {!isHomeLoading && !homeError && featuredAlumni.length === 0 && (
          <div className="max-w-2xl mx-auto rounded-2xl bg-white border border-black/[0.08] p-8 text-center mb-10">
            <p className="text-sm text-[#1C2117]/75 mb-4">
              No featured alumni profiles are currently highlighted. Explore all
              published profiles in the Alumni Directory.
            </p>
            <Link
              href="/search"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#313607] hover:bg-[#1C2117] text-white text-sm font-semibold transition-colors no-underline"
            >
              <span>Browse Alumni Directory</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Scoped Empty State when filtered by campus */}
        {!isHomeLoading &&
          !homeError &&
          featuredAlumni.length > 0 &&
          displayedItems.length === 0 && (
            <div className="rounded-2xl bg-white border border-black/[0.08] p-8 text-center mb-10">
              <p className="text-sm text-[#1C2117]/75 mb-4">
                No featured alumni profiles match this campus filter right now.
              </p>
              <Link
                href={`/search?institution=${encodeURIComponent(activeCampus)}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#313607] hover:bg-[#1C2117] text-white text-sm font-semibold transition-colors no-underline"
              >
                <span>Browse Campus Alumni</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

        {/* Classic AlumniCard Grid */}
        {!isHomeLoading && !homeError && displayedItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            {displayedItems.map((alumni, index) => (
              <AlumniCard
                key={alumni.publicId || alumni._id || index}
                alumni={alumni}
                index={index}
                className="h-full"
              />
            ))}
          </div>
        )}

        {/* Centered Directory CTA */}
        <div className="text-center">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-[#313607] text-[#1C2117] hover:text-white border border-black/[0.08] shadow-xs text-sm font-semibold transition-colors no-underline"
          >
            <span>Explore Full Alumni Directory</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
