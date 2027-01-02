"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { alumniApi, homeApi } from "@/lib/api";
import type {
  Alumni,
  Institution,
  PublicStatsSummary,
  WebsiteSettingsData,
} from "@/types";
import HeroSearchZone from "./HeroSearchZone";
import ImpactStatsSection from "./ImpactStatsSection";
import EmployerMarquee from "./EmployerMarquee";
import FeaturedAlumniSection from "./FeaturedAlumniSection";
import AlumniQuickPeekDrawer from "./AlumniQuickPeekDrawer";
import CampusesSection from "./CampusesSection";
import CommunityBridgeStrip from "./CommunityBridgeStrip";
import {
  extractUniqueEmployers,
  type FeaturedAlumniItem,
} from "./homeHelpers";

interface HomePayload {
  settings?: WebsiteSettingsData;
  institutions?: Institution[];
  featuredAlumni?: Alumni[];
  counts?: {
    publishedAlumni?: number;
    mentorsAvailable?: number;
  };
}

export default function HomePage() {
  const [statsSummary, setStatsSummary] = useState<PublicStatsSummary | null>(
    null
  );
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [isHomeLoading, setIsHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);

  const [marqueeCompanies, setMarqueeCompanies] = useState<string[]>([]);
  const [marqueeAlumni, setMarqueeAlumni] = useState<Alumni[]>([]);
  const [selectedAlumnus, setSelectedAlumnus] =
    useState<FeaturedAlumniItem | null>(null);

  const fetchStats = useCallback((signal?: AbortSignal) => {
    return alumniApi
      .getStats(signal)
      .then((res) => {
        if (signal?.aborted) return;
        setStatsError(null);
        if (res?.data?.summary) {
          setStatsSummary(res.data.summary);
        } else if (typeof res?.data?.totalAlumni === "number") {
          setStatsSummary({
            publishedAlumni: res.data.totalAlumni,
            activeInstitutions: 0,
            departments: Array.isArray(res.data.departmentStats)
              ? res.data.departmentStats.length
              : 0,
            cities: 0,
            employers: 0,
            mentors: null,
          });
        } else {
          setStatsSummary(null);
        }
      })
      .catch((err) => {
        if ((err as Error)?.name === "AbortError" || signal?.aborted) return;
        setStatsSummary(null);
        setStatsError(
          err instanceof Error
            ? err.message
            : "Unable to load alumni network statistics."
        );
      })
      .finally(() => {
        if (!signal?.aborted) {
          setIsStatsLoading(false);
        }
      });
  }, []);

  const fetchHome = useCallback((signal?: AbortSignal) => {
    return homeApi
      .getHomeData(signal)
      .then((res) => {
        if (signal?.aborted) return;
        setHomeError(null);
        if (res?.success === false) {
          setHomeData(null);
          return;
        }
        if (res?.data) {
          setHomeData(res.data as HomePayload);
        }
      })
      .catch((err) => {
        if ((err as Error)?.name === "AbortError" || signal?.aborted) return;
        setHomeData(null);
        setHomeError(
          err instanceof Error
            ? err.message
            : "Unable to load featured alumni content."
        );
      })
      .finally(() => {
        if (!signal?.aborted) {
          setIsHomeLoading(false);
        }
      });
  }, []);

  const fetchMarqueeEmployers = useCallback((signal?: AbortSignal) => {
    return alumniApi
      .getAlumni({ limit: 50 }, { signal })
      .then((res) => {
        if (signal?.aborted) return;
        if (Array.isArray(res?.filters?.companies)) {
          setMarqueeCompanies(res.filters.companies);
        }
        if (Array.isArray(res?.data)) {
          setMarqueeAlumni(res.data);
        }
      })
      .catch(() => {
        // Non-blocking marquee fetch: silently fall back to featured/default employers
      });
  }, []);

  const retryStats = () => {
    setIsStatsLoading(true);
    setStatsError(null);
    void fetchStats();
  };

  const retryHome = () => {
    setIsHomeLoading(true);
    setHomeError(null);
    void fetchHome();
  };

  useEffect(() => {
    const controller = new AbortController();
    void fetchStats(controller.signal);
    void fetchHome(controller.signal);
    void fetchMarqueeEmployers(controller.signal);
    return () => controller.abort();
  }, [fetchStats, fetchHome, fetchMarqueeEmployers]);

  const visibility = homeData?.settings?.sectionVisibility;
  const hero = homeData?.settings?.hero;
  const backendInstitutions = homeData?.institutions || [];
  const featuredAlumni = useMemo(
    () => homeData?.featuredAlumni || [],
    [homeData]
  );

  const employers = useMemo(
    () =>
      extractUniqueEmployers(marqueeCompanies, marqueeAlumni, featuredAlumni),
    [marqueeCompanies, marqueeAlumni, featuredAlumni]
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#E6F0F8] via-[#EAF3EE] to-[#F3F6F4] text-slate-900 overflow-x-clip">
      {/* Zones 1 & 2: Full-Bleed Hero & Floating Quick-Search Bar */}
      <HeroSearchZone hero={hero} />

      {/* Zone 3: Impact Stats & Employer Marquee */}
      <ImpactStatsSection
        statsSummary={statsSummary}
        isStatsLoading={isStatsLoading}
        statsError={statsError}
        onRetryStats={retryStats}
      />
      <EmployerMarquee employers={employers} />

      {/* Zone 4: Featured Alumni & Quick-Peek Drawer */}
      <FeaturedAlumniSection
        featuredAlumni={featuredAlumni}
        institutions={backendInstitutions}
        isHomeLoading={isHomeLoading}
        homeError={homeError}
        onRetryHome={retryHome}
        onSelectAlumni={setSelectedAlumnus}
        visible={visibility?.showFeaturedAlumni !== false}
      />

      <AlumniQuickPeekDrawer
        alumnus={selectedAlumnus}
        onClose={() => setSelectedAlumnus(null)}
      />

      {/* Zone 5: Our Polytechnic Campuses */}
      <CampusesSection visible={visibility?.showInstitutions !== false} />

      {/* Zone 6: Community Bridge Strip (Zone 7 Footer rendered by layout) */}
      <CommunityBridgeStrip />
    </div>
  );
}
