"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  Users,
  Globe,
  Building2,
  Calendar,
  Heart,
  GraduationCap,
  ArrowRight,
  TrendingUp,
  Linkedin,
  MapPin,
  Briefcase,
  Award,
  Megaphone,
} from "lucide-react";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import AlumniCard, { type AlumniCardData } from "@/components/common/AlumniCard";
import AlumniCtaBanner from "@/components/common/AlumniCtaBanner";
import { useCallback, useEffect, useState } from "react";
import { alumniApi, homeApi } from "@/lib/api";
import { t } from "@/lib/i18n";
import type {
  Alumni,
  AlumniEvent,
  AnnouncementItem,
  Institution,
  JobOpportunity,
  PublicStatsSummary,
  SuccessStory,
  WebsiteSettingsData,
} from "@/types";

interface HomePayload {
  settings?: WebsiteSettingsData;
  institutions?: Institution[];
  featuredAlumni?: Alumni[];
  counts?: {
    publishedAlumni?: number;
    mentorsAvailable?: number;
  };
  successStories?: SuccessStory[];
  upcomingEvents?: AlumniEvent[];
  latestOpportunities?: JobOpportunity[];
  announcements?: AnnouncementItem[];
}

function mapAlumniToCard(item: Alumni): AlumniCardData {
  const dept =
    typeof item.departmentId === "object" && item.departmentId
      ? item.departmentId.name
      : item.department || item.branch || "";
  return {
    id: item.publicId || item._id,
    _id: item._id,
    publicId: item.publicId,
    name: item.name || item.fullName || "Alumni",
    batch: item.graduationYear ? String(item.graduationYear) : item.batch,
    department: dept,
    role: item.currentDesignation || item.role || item.jobTitle || "",
    company: item.currentCompany || item.company || item.companyName || "",
    location: item.currentCity || item.location || item.currentLocation || "",
    image: item.photoUrl || item.photo || item.profilePhoto || "",
    photoUrl: item.photoUrl || item.photo || item.profilePhoto || "",
    linkedin: item.linkedInUrl || item.linkedin || item.linkedinProfile || "",
    profileUrl: `/alumni/${item.publicId || item._id}`,
  };
}

function buildStatsCards(summary: PublicStatsSummary | null) {
  if (!summary) return [];

  const cards = [
    {
      icon: Users,
      numericValue: summary.publishedAlumni,
      label: "Alumni Connected",
      badge: "Active Network",
      badgeIcon: Users,
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
      iconGradient: "from-blue-600 to-indigo-600",
      shadowColor: "shadow-blue-500/25",
      hoverBorder: "hover:border-blue-300 hover:shadow-blue-500/10",
      accentGradient: "from-blue-500 to-indigo-500",
      progressWidth: "w-4/5",
      description: "Verified graduates and scholars connected across disciplines and batches.",
    },
    summary.cities > 0
      ? {
          icon: MapPin,
          numericValue: summary.cities,
          label: "Cities Represented",
          badge: "Geographic Reach",
          badgeIcon: MapPin,
          badgeClass: "bg-purple-50 text-purple-700 border-purple-200/60",
          iconGradient: "from-purple-600 to-indigo-600",
          shadowColor: "shadow-purple-500/25",
          hoverBorder: "hover:border-purple-300 hover:shadow-purple-500/10",
          accentGradient: "from-purple-500 to-indigo-500",
          progressWidth: "w-3/4",
          description: "Represented across industrial, technical, and public sector locations.",
        }
      : {
          icon: GraduationCap,
          numericValue: summary.activeInstitutions,
          label: "Active Institutions",
          badge: "Dual Campus Network",
          badgeIcon: GraduationCap,
          badgeClass: "bg-purple-50 text-purple-700 border-purple-200/60",
          iconGradient: "from-purple-600 to-indigo-600",
          shadowColor: "shadow-purple-500/25",
          hoverBorder: "hover:border-purple-300 hover:shadow-purple-500/10",
          accentGradient: "from-purple-500 to-indigo-500",
          progressWidth: "w-3/4",
          description: "Government polytechnic institutions united on one official platform.",
        },
    summary.employers > 0
      ? {
          icon: Building2,
          numericValue: summary.employers,
          label: "Companies & PSUs",
          badge: "Employers",
          badgeIcon: Building2,
          badgeClass: "bg-cyan-50 text-cyan-800 border-cyan-200/60",
          iconGradient: "from-blue-700 via-indigo-600 to-cyan-600",
          shadowColor: "shadow-cyan-500/20",
          hoverBorder: "hover:border-cyan-300 hover:shadow-cyan-500/10",
          accentGradient: "from-blue-600 to-cyan-500",
          progressWidth: "w-2/3",
          description: "Graduates contributing across public undertakings, core engineering, and tech.",
        }
      : {
          icon: Building2,
          numericValue: summary.departments,
          label: "Represented Departments",
          badge: "Engineering Disciplines",
          badgeIcon: Building2,
          badgeClass: "bg-cyan-50 text-cyan-800 border-cyan-200/60",
          iconGradient: "from-blue-700 via-indigo-600 to-cyan-600",
          shadowColor: "shadow-cyan-500/20",
          hoverBorder: "hover:border-cyan-300 hover:shadow-cyan-500/10",
          accentGradient: "from-blue-600 to-cyan-500",
          progressWidth: "w-2/3",
          description: "Technical diploma and post-graduate disciplines represented in the directory.",
        },
  ];

  return cards.filter((c) => typeof c.numericValue === "number" && c.numericValue > 0);
}

function AnimatedCounter({ value }: { value: number }) {
  const [count, setCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const fallbackTimer = setTimeout(() => setHasStarted(true), 50);
    return () => clearTimeout(fallbackTimer);
  }, []);

  useEffect(() => {
    if (!hasStarted) return;
    const duration = 600;
    const startTime = performance.now();
    let animationFrameId: number;

    function updateCounter(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentCount = Math.floor(easeOut * value);
      setCount(currentCount);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(updateCounter);
      } else {
        setCount(value);
      }
    }

    animationFrameId = requestAnimationFrame(updateCounter);
    return () => cancelAnimationFrame(animationFrameId);
  }, [hasStarted, value]);

  return (
    <motion.span
      onViewportEnter={() => setHasStarted(true)}
      viewport={{ once: true, amount: 0.3 }}
    >
      {count}
    </motion.span>
  );
}

export default function HomePage() {
  const [statsSummary, setStatsSummary] = useState<PublicStatsSummary | null>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [isHomeLoading, setIsHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);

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
    return () => controller.abort();
  }, [fetchStats, fetchHome]);

  const dynamicStats = buildStatsCards(statsSummary);
  const visibility = homeData?.settings?.sectionVisibility;
  const hero = homeData?.settings?.hero;
  const backendInstitutions = homeData?.institutions || [];
  const displayedFeatured: AlumniCardData[] = (homeData?.featuredAlumni || []).map(
    mapAlumniToCard
  );
  const backendAnnouncements = homeData?.announcements || [];
  const backendStories = homeData?.successStories || [];
  const backendEvents = homeData?.upcomingEvents || [];
  const backendOpportunities = homeData?.latestOpportunities || [];
  const mentorsAvailable =
    homeData?.counts?.mentorsAvailable ?? statsSummary?.mentors ?? 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* BEGIN: HeroSection */}
      <section className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full" data-purpose="hero-banner">
        <div className="relative rounded-3xl overflow-hidden min-h-[580px] lg:min-h-[620px] flex items-end shadow-2xl p-6 sm:p-10 lg:p-14">
          {/* Background Image */}
          <img
            src="/images/Gemini_Generated_Image_cd4c31d6a05bb881.png"
            alt="Savitri Bai Phule Government Polytechnic, Azamgarh campus"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {/* Subtle dark readability scrim preserving natural campus colors */}
          <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/80 via-slate-900/35 to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />

          {/* Content Container */}
          <motion.div
            className="relative z-10 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-8"
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            {/* Left Column: Headline, Subtitle, and Primary CTA */}
            <div className="max-w-2xl text-left">
              {/* Portal Identity Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/20 text-xs font-semibold text-white mb-5 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>{hero?.badge || "Azamgarh Government Polytechnics Alumni Portal"}</span>
              </div>

              {/* Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight mb-4">
                {hero?.headline || (
                  <>
                    Connecting Alumni.<br className="hidden sm:inline" /> Sustaining Excellence.
                  </>
                )}
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-emerald-50/90 max-w-xl mb-8 leading-relaxed font-normal">
                {hero?.subheadline ||
                  "Connecting graduates of Savitri Bai Phule Government Polytechnic, Azamgarh and Government Polytechnic Bhilihili, Azamgarh across engineering, industry, and public service."}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="bg-white hover:bg-gray-100 text-gray-900 font-semibold px-7 py-3.5 rounded-full inline-flex items-center gap-2.5 shadow-lg transition-transform hover:scale-105 active:scale-95 text-sm sm:text-base no-underline"
                >
                  <span>{hero?.primaryCtaText || "Join Us"}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/search"
                  className="bg-white/15 hover:bg-white/25 text-white backdrop-blur-md border border-white/20 font-medium px-6 py-3.5 rounded-full inline-flex items-center gap-2 transition-all hover:scale-105 text-sm sm:text-base no-underline"
                >
                  <Users className="w-4 h-4" />
                  <span>{hero?.secondaryCtaText || "Search Alumni"}</span>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
      {/* END: HeroSection */}

      {/* BEGIN: StatsSection (Data Summary) */}
      {(isStatsLoading || statsError || dynamicStats.length > 0) && (
        <section className="relative py-12 lg:py-16 bg-gradient-to-b from-white via-slate-50/60 to-white border-b border-gray-100 overflow-hidden" data-purpose="stats-counter">
          {/* Subtle ambient decorative glow elements */}
          <div className="absolute -top-24 left-1/4 w-96 h-96 bg-blue-100/40 rounded-full blur-3xl pointer-events-none -z-10" />
          <div className="absolute -bottom-24 right-1/4 w-96 h-96 bg-purple-100/30 rounded-full blur-3xl pointer-events-none -z-10" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {statsError && !isStatsLoading ? (
              <div
                role="alert"
                className="rounded-2xl bg-red-50 border border-red-200 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <p className="text-sm text-red-700 font-medium">{statsError}</p>
                <button
                  type="button"
                  onClick={retryStats}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {isStatsLoading
                ? [0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      aria-busy="true"
                      className="bg-white/80 backdrop-blur-md rounded-2xl p-7 sm:p-8 border border-slate-200/80 shadow-sm flex flex-col justify-between animate-pulse"
                    >
                      <div className="flex items-center justify-between mb-6">
                        <div className="w-14 h-14 rounded-2xl bg-slate-200" />
                        <div className="w-24 h-6 rounded-full bg-slate-200" />
                      </div>
                      <div>
                        <div className="w-24 h-11 rounded-lg bg-slate-200 mb-3" />
                        <div className="w-40 h-5 rounded bg-slate-200 mb-2" />
                        <div className="w-full h-4 rounded bg-slate-100" />
                      </div>
                      <div className="mt-6 w-full h-1 bg-slate-100 rounded-full" />
                    </div>
                  ))
                : dynamicStats.map((stat, index) => {
                    const Icon = stat.icon;
                    const BadgeIcon = stat.badgeIcon;
                    return (
                      <motion.div
                        key={stat.label}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 * (index + 1) }}
                        viewport={{ once: true }}
                        className={`group relative bg-white/80 backdrop-blur-md rounded-2xl p-7 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-xl ${stat.hoverBorder} hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between`}
                      >
                        <div className="flex items-center justify-between mb-6">
                          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${stat.iconGradient} text-white flex items-center justify-center text-xl shadow-md ${stat.shadowColor} group-hover:scale-110 group-hover:rotate-2 transition-transform duration-300`}>
                            <Icon className="w-6 h-6" />
                          </div>
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${stat.badgeClass}`}>
                            <BadgeIcon className="w-3 h-3" />
                            <span>{stat.badge}</span>
                          </span>
                        </div>
                        <div>
                          <div className="flex items-baseline gap-1 mb-1.5">
                            <span className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tight">
                              <AnimatedCounter value={stat.numericValue} />
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-gray-900 mb-1">{stat.label}</h3>
                          <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                            {stat.description}
                          </p>
                        </div>
                        {/* Card bottom progress accent line */}
                        <div className="mt-6 w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full bg-gradient-to-r ${stat.accentGradient} rounded-full ${stat.progressWidth} group-hover:w-full transition-all duration-700`} />
                        </div>
                      </motion.div>
                    );
                  })}
            </div>
            )}
          </div>
        </section>
      )}
      {/* END: StatsSection */}

      {/* BEGIN: FeaturedAlumniSection */}
      <section className="py-20 bg-gray-50/50" data-purpose="featured-alumni">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight sm:text-4xl mb-3">
              Featured Alumni
            </h2>
            <p className="text-gray-500 text-base">
              Published alumni profiles highlighted by the administration
            </p>
          </div>

          {/* Alumni Cards Grid — strictly driven by approved featured records, no hardcoded fallbacks */}
          {visibility?.showFeaturedAlumni !== false && (
            <>
              {isHomeLoading && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-6">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      aria-busy="true"
                      className="rounded-3xl bg-white border border-gray-200 p-8 animate-pulse h-64"
                    />
                  ))}
                </div>
              )}

              {!isHomeLoading && homeError && (
                <div
                  role="alert"
                  className="max-w-2xl mx-auto rounded-2xl bg-red-50 border border-red-200 px-6 py-5 text-center"
                >
                  <p className="text-sm text-red-700 font-medium mb-3">{homeError}</p>
                  <button
                    type="button"
                    onClick={retryHome}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!isHomeLoading && !homeError && displayedFeatured.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                  {displayedFeatured.map((alumni, index) => (
                    <AlumniCard key={alumni.id || alumni._id} alumni={alumni} index={index} />
                  ))}
                </div>
              )}

              {!isHomeLoading && !homeError && displayedFeatured.length === 0 && (
                <div className="max-w-2xl mx-auto rounded-2xl bg-white border border-gray-200 p-8 text-center">
                  <p className="text-sm text-gray-600 mb-4">
                    No featured alumni profiles are currently highlighted. Explore all published
                    profiles in the Alumni Directory.
                  </p>
                  <Link
                    href="/search"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors no-underline"
                  >
                    <span>Browse Alumni Directory</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </>
          )}

          {/* View All Button - Commented out */}
          {/* <div className="text-center">
            <Link
              href="/institution"
              className="inline-block bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 text-sm font-semibold px-6 py-2.5 rounded-lg shadow-sm transition-colors no-underline"
            >
              View All Achievements
            </Link>
          </div> */}
        </div>
      </section>
      {/* END: FeaturedAlumniSection */}

      {/* Dual-Campus Institutions Section */}
      {visibility?.showInstitutions !== false && backendInstitutions.length > 0 && (
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight sm:text-4xl mb-2">
              Our Polytechnic Campuses
            </h2>
            <p className="text-gray-500 text-base">
              Explore institutional profiles, academic departments, faculty, and alumni communities.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {backendInstitutions.map((inst) => (
              <Link
                key={inst._id}
                href={`/institution/${inst.slug}`}
                className="group rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-blue-300 transition-all no-underline"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 mb-2">
                      <GraduationCap className="w-3.5 h-3.5" />
                      Est. {inst.establishedYear}
                    </span>
                    <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {inst.name}
                    </h3>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors shrink-0 mt-1" />
                </div>
                {inst.description && (
                  <p className="text-sm text-gray-600 line-clamp-2 mb-3">{inst.description}</p>
                )}
                {inst.address && (
                  <p className="text-xs text-gray-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{inst.address}</span>
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Dynamic Community Sections (Announcements, Stories, Events, Opportunities, Mentorship) */}
      {(backendAnnouncements.length > 0 ||
        backendStories.length > 0 ||
        backendEvents.length > 0 ||
        backendOpportunities.length > 0 ||
        mentorsAvailable > 0) && (
        <section className="py-14 bg-white border-t border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            {visibility?.showAnnouncements !== false && backendAnnouncements.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Megaphone className="w-5 h-5 text-amber-600" />
                    Official Announcements
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {backendAnnouncements.map((item) => (
                    <div key={item._id} className="rounded-xl border border-amber-200/70 bg-amber-50/40 p-5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                          {item.priority}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(item.publishDate).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-gray-900 mb-1">{item.title}</h3>
                      <p className="text-sm text-gray-600 line-clamp-2">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {visibility?.showSuccessStories !== false && backendStories.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-indigo-600" />
                    Alumni Success Stories
                  </h2>
                  <Link href="/success-stories" className="text-sm font-semibold text-blue-600 hover:underline no-underline">
                    View all stories
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {backendStories.map((story) => (
                    <Link
                      key={story._id}
                      href={`/success-stories/${story.slug}`}
                      className="rounded-xl border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow no-underline block"
                    >
                      <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 mb-2">
                        {story.category}
                      </span>
                      <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-2">{story.title}</h3>
                      <p className="text-xs text-gray-500 mb-2">
                        {story.alumniName} {story.alumniBatch ? `• Batch ${story.alumniBatch}` : ""}
                      </p>
                      <p className="text-sm text-gray-600 line-clamp-2">{story.description}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {visibility?.showEvents !== false && backendEvents.length > 0 && (
                <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-purple-600" />
                      Upcoming Events
                    </h2>
                    <Link href="/events" className="text-sm font-semibold text-blue-600 hover:underline no-underline">
                      All events
                    </Link>
                  </div>
                  <div className="space-y-3">
                    {backendEvents.map((ev) => (
                      <Link
                        key={ev._id}
                        href={`/events/${ev.slug}`}
                        className="block rounded-xl bg-white border border-gray-200 p-4 hover:border-purple-300 transition-colors no-underline"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-gray-900 text-sm">{ev.title}</h3>
                          <span className="text-xs font-medium text-purple-700">
                            {new Date(ev.startDate).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{ev.venue || ev.eventType}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {visibility?.showOpportunities !== false && backendOpportunities.length > 0 && (
                <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-emerald-600" />
                      Job &amp; Referral Opportunities
                    </h2>
                    <Link href="/opportunities" className="text-sm font-semibold text-blue-600 hover:underline no-underline">
                      All opportunities
                    </Link>
                  </div>
                  <div className="space-y-3">
                    {backendOpportunities.map((job) => (
                      <Link
                        key={job._id}
                        href={`/opportunities/${job.slug}`}
                        className="block rounded-xl bg-white border border-gray-200 p-4 hover:border-emerald-300 transition-colors no-underline"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-gray-900 text-sm">{job.title}</h3>
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            {job.opportunityType}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {job.company} • {job.workMode}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {visibility?.showMentorship !== false && mentorsAvailable > 0 && (
              <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold mb-1">Alumni Mentorship Network</h2>
                  <p className="text-sm text-indigo-100">
                    Connect with {mentorsAvailable} verified alumni mentors for career guidance, interview prep, and technical advice.
                  </p>
                </div>
                <Link
                  href="/mentorship"
                  className="bg-white text-indigo-700 font-semibold px-5 py-2.5 rounded-full text-sm inline-flex items-center gap-2 shrink-0 hover:bg-indigo-50 transition-colors no-underline"
                >
                  <span>Browse Mentors</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Alumni Network CTA Banner */}
      <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full mb-12">
        <AlumniCtaBanner />
      </div>

      {/* Quick Links Grid & CTA Section - Commented out */}
      {/* 
      <section style={{ backgroundColor: '#f9fafb', padding: '2rem 1rem 4rem' }}>
        <div style={{ maxWidth: '80rem', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            // Upcoming Events Card
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem', 
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: '3rem', 
                height: '3rem', 
                backgroundColor: '#ede9fe',
                borderRadius: '0.75rem', 
                marginBottom: '1rem' 
              }}>
                <Calendar style={{ width: '1.5rem', height: '1.5rem', color: '#7c3aed' }} />
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
                {t('home.events.title')}
              </h3>
              <div style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
                {upcomingEvents.map((event) => (
                  <div key={event.id} style={{ marginBottom: '0.75rem' }}>
                    <p style={{ fontSize: '0.875rem', fontWeight: '500', color: '#111827' }}>{event.title}</p>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280' }}>{event.date} • {event.location}</p>
                  </div>
                ))}
              </div>
              <Link href="/events">
                <button style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  backgroundColor: 'transparent',
                  color: '#374151',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  cursor: 'pointer'
                }}>
                  {t('home.events.viewAll')}
                </button>
              </Link>
            </div>

            // Mentorship Program Card
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem', 
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: '3rem', 
                height: '3rem', 
                backgroundColor: '#ede9fe',
                borderRadius: '0.75rem', 
                marginBottom: '1rem' 
              }}>
                <Users style={{ width: '1.5rem', height: '1.5rem', color: '#7c3aed' }} />
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
                {t('home.mentorship.title')}
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                {t('home.mentorship.description')}
              </p>
              <Link href="/mentorship">
                <button style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  backgroundColor: 'transparent',
                  color: '#374151',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  cursor: 'pointer'
                }}>
                  {t('home.mentorship.getStarted')}
                </button>
              </Link>
            </div>

            // Support Your Alma Mater Card
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem', 
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: '3rem', 
                height: '3rem', 
                backgroundColor: '#fce7f3',
                borderRadius: '0.75rem', 
                marginBottom: '1rem' 
              }}>
                <Heart style={{ width: '1.5rem', height: '1.5rem', color: '#ec4899' }} />
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
                {t('home.donate.title')}
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                {t('home.donate.description')}
              </p>
              <Link href="/donate">
                <button style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  backgroundColor: 'transparent',
                  color: '#374151',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  cursor: 'pointer'
                }}>
                  {t('home.donate.donateNow')}
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      // CTA Section
      <section style={{ 
        background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', 
        padding: '4rem 1rem', 
        color: 'white' 
      }}>
        <div style={{ maxWidth: '56rem', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '600', marginBottom: '1rem' }}>
            {t('home.cta.notRegistered')}
          </h2>
          <p style={{ fontSize: '1.125rem', marginBottom: '2rem', color: 'rgba(255,255,255,0.9)' }}>
            {t('home.cta.notRegisteredSubtitle')}
          </p>
          <Link href="/register">
            <button style={{
              padding: '0.875rem 2rem',
              backgroundColor: 'white',
              color: '#111827',
              fontSize: '1rem',
              fontWeight: '500',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: 'pointer'
            }}>
              {t('home.cta.registerNow')}
            </button>
          </Link>
        </div>
      </section>
      */}
    </div>
  );
}
