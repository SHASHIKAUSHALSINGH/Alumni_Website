"use client";

import type { ComponentType } from "react";
import { Building2, GraduationCap, MapPin, Users } from "lucide-react";
import type { PublicStatsSummary } from "@/types";
import StatTiltCard, { type StatAccentTheme } from "./StatTiltCard";

interface ImpactStatsSectionProps {
  statsSummary: PublicStatsSummary | null;
  isStatsLoading: boolean;
  statsError: string | null;
  onRetryStats: () => void;
}

interface StatCardConfig {
  icon: ComponentType<{ className?: string }>;
  numericValue: number;
  label: string;
  showPlus: boolean;
  description: string;
  accent: StatAccentTheme;
}

function buildStatsCards(summary: PublicStatsSummary | null): StatCardConfig[] {
  if (!summary) return [];

  const cards: StatCardConfig[] = [
    {
      icon: Users,
      numericValue: summary.publishedAlumni,
      label: "Alumni Connected",
      showPlus: true,
      description: "Verified graduates across all batches",
      accent: "sky",
    },
    summary.cities > 0
      ? {
          icon: MapPin,
          numericValue: summary.cities,
          label: "Cities Represented",
          showPlus: true,
          description: "Spanning India & global hubs",
          accent: "emerald",
        }
      : {
          icon: GraduationCap,
          numericValue: summary.activeInstitutions,
          label: "Active Institutions",
          showPlus: false,
          description: "Government polytechnics on one platform",
          accent: "emerald",
        },
    summary.employers > 0
      ? {
          icon: Building2,
          numericValue: summary.employers,
          label: "Companies & PSUs",
          showPlus: true,
          description: "Leading PSUs, MNCs & startups",
          accent: "amber",
        }
      : {
          icon: Building2,
          numericValue: summary.departments,
          label: "Represented Departments",
          showPlus: false,
          description: "Technical diploma & PG disciplines",
          accent: "amber",
        },
  ];

  return cards.filter(
    (c) => typeof c.numericValue === "number" && c.numericValue > 0
  );
}

export default function ImpactStatsSection({
  statsSummary,
  isStatsLoading,
  statsError,
  onRetryStats,
}: ImpactStatsSectionProps) {
  const dynamicStats = buildStatsCards(statsSummary);

  if (!isStatsLoading && !statsError && dynamicStats.length === 0) {
    return null;
  }

  return (
    <section
      className="pt-12 sm:pt-14 pb-8 sm:pb-10"
      data-purpose="stats-counter"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {statsError && !isStatsLoading ? (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <p className="text-sm text-red-700 font-medium">{statsError}</p>
            <button
              type="button"
              onClick={onRetryStats}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {isStatsLoading
              ? [0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    aria-busy="true"
                    className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs animate-pulse"
                  >
                    <div className="flex items-start justify-between mb-6">
                      <div className="w-32 h-4 rounded bg-slate-100 mt-1" />
                      <div className="w-11 h-11 rounded-xl bg-slate-100" />
                    </div>
                    <div className="w-28 h-10 rounded-lg bg-slate-100 mb-3" />
                    <div className="w-4/5 h-4 rounded bg-slate-100" />
                  </div>
                ))
              : dynamicStats.map((stat, index) => (
                  <StatTiltCard
                    key={stat.label}
                    label={stat.label}
                    numericValue={stat.numericValue}
                    showPlus={stat.showPlus}
                    description={stat.description}
                    icon={stat.icon}
                    accent={stat.accent}
                    animationDelay={`${-index * 2}s`}
                  />
                ))}
          </div>
        )}
      </div>
    </section>
  );
}
