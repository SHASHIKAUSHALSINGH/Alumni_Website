"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AlumniCtaBanner from "@/components/common/AlumniCtaBanner";
import { institutionApi } from "@/lib/api";
import type { Department, Institution } from "@/types";
import {
  INSTITUTION_KEY_TO_SLUG,
  INSTITUTION_SLUG_TO_KEY,
  type InstitutionKey,
  type InstitutionSlug,
} from "./institutionRouting";
import {
  School,
  Building2,
  Landmark,
  ShieldCheck,
  CheckCircle2,
  Award,
  Users,
  Phone,
  Mail,
  Globe,
  MapPin,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Cpu,
  Wrench,
  Terminal,
  Plane,
  ArrowRight,
  ArrowDown,
  Clock,
  Layers,
  UserCheck,
  Images,
  GraduationCap,
  AlertCircle,
  Loader2,
  Info,
  RefreshCw,
} from "lucide-react";

type GalleryItemView = {
  id: string;
  src: string;
  title: string;
  badge: string;
  category: string;
};

function getDepartmentIcon(slug: string) {
  switch (slug) {
    case "civil":
      return { Icon: Building2, boxClass: "bg-blue-50 text-blue-600" };
    case "electrical":
      return { Icon: Cpu, boxClass: "bg-amber-50 text-amber-600" };
    case "electronics":
      return { Icon: Terminal, boxClass: "bg-purple-50 text-purple-600" };
    case "mechanical":
      return { Icon: Wrench, boxClass: "bg-emerald-50 text-emerald-600" };
    case "drone-technology":
      return { Icon: Plane, boxClass: "bg-cyan-50 text-cyan-700" };
    default:
      return { Icon: BookOpen, boxClass: "bg-slate-100 text-slate-600" };
  }
}

function formatSafeUrl(url?: string): string {
  const trimmed = (url || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

function buildCampusGallery(institution: Institution | null): GalleryItemView[] {
  if (!institution) return [];
  const fromCampusImages = (institution.campusImages || [])
    .filter((img) => Boolean(formatSafeUrl(img.url)))
    .map((img, idx) => ({
      id: img._id || `img-${idx}`,
      src: img.url,
      title: img.title || institution.shortName,
      badge: img.category || "Campus",
      category: (img.category || "campus").toLowerCase(),
    }));

  const fromGalleryItems = (institution.campusGallery || [])
    .filter(
      (item) =>
        Boolean(formatSafeUrl(item.imageUrl)) &&
        String(item.institutionId) === String(institution._id)
    )
    .map((item) => ({
      id: item._id,
      src: item.imageUrl,
      title: item.title,
      badge: item.category || "Gallery",
      category: (item.category || "campus").toLowerCase(),
    }));

  return [...fromCampusImages, ...fromGalleryItems];
}

function sortDepartments(departments: Department[]): Department[] {
  const order: Record<string, number> = { ACTIVE: 0, UNCONFIRMED: 1, HISTORICAL: 2 };
  return [...departments].sort((a, b) => {
    const oa = order[a.admissionStatus || "ACTIVE"] ?? 0;
    const ob = order[b.admissionStatus || "ACTIVE"] ?? 0;
    if (oa !== ob) return oa - ob;
    return a.name.localeCompare(b.name);
  });
}

export default function InstitutionPage({
  initialInstitutionSlug,
}: {
  initialInstitutionSlug?: InstitutionSlug;
} = {}) {
  const router = useRouter();
  const [selectedCampus, setSelectedCampus] = useState<InstitutionKey>(
    initialInstitutionSlug ? INSTITUTION_SLUG_TO_KEY[initialInstitutionSlug] : "sbp"
  );
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [galleryFilter, setGalleryFilter] = useState<string>("all");
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (initialInstitutionSlug) {
      setSelectedCampus(INSTITUTION_SLUG_TO_KEY[initialInstitutionSlug]);
    }
  }, [initialInstitutionSlug]);

  const activeInstitutionSlug = INSTITUTION_KEY_TO_SLUG[selectedCampus];

  const loadInstitution = useCallback(
    async (slug: InstitutionSlug, signal?: AbortSignal) => {
      const reqId = ++reqIdRef.current;
      setIsLoading(true);
      setError(null);
      setInstitution(null);
      setCurrentSlide(0);
      setGalleryFilter("all");

      try {
        const res = await institutionApi.getBySlug(slug, signal);
        if (reqId !== reqIdRef.current || signal?.aborted) return;
        setInstitution(res.data || null);
      } catch (err) {
        if ((err as Error)?.name === "AbortError" || signal?.aborted) return;
        if (reqId !== reqIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load institutional data. Please try again."
        );
      } finally {
        if (reqId === reqIdRef.current && !signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadInstitution(activeInstitutionSlug, controller.signal);
    return () => controller.abort();
  }, [activeInstitutionSlug, loadInstitution]);

  const handleSelectCampus = (campus: InstitutionKey) => {
    if (campus === selectedCampus) return;
    setSelectedCampus(campus);
    router.replace(`/institution/${INSTITUTION_KEY_TO_SLUG[campus]}`, {
      scroll: false,
    });
  };

  const galleryItems = buildCampusGallery(institution);
  const galleryCategories = Array.from(
    new Set(galleryItems.map((item) => item.category).filter(Boolean))
  );
  const filteredGallery =
    galleryFilter === "all"
      ? galleryItems
      : galleryItems.filter((img) => img.category === galleryFilter);

  const departments = sortDepartments(institution?.departments || []);
  const coreDepartments = departments.filter(
    (d) => (d.admissionStatus || "ACTIVE") === "ACTIVE"
  );
  const secondaryDepartments = departments.filter(
    (d) => (d.admissionStatus || "ACTIVE") !== "ACTIVE"
  );

  const seatIntake = institution?.publishedSeatIntake;
  const principal = institution?.principalDetails;
  const verification = institution?.verification;
  const websiteHref = formatSafeUrl(institution?.website);
  const mapsHref = formatSafeUrl(institution?.googleMapsUrl);
  const publishedAlumniCount = institution?.metrics?.publishedAlumniCount ?? 0;
  const unassignedLegacyAlumniCount =
    institution?.metrics?.unassignedLegacyAlumniCount ?? 0;

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-800 flex flex-col font-sans">
      {/* STICKY SECONDARY SWITCHER & NAV */}
      <div className="sticky top-20 z-40 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 shadow-sm transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Institution Switcher Pill */}
          <div
            className="w-full md:w-auto p-1 rounded-2xl bg-slate-100/90 border border-slate-200 flex items-stretch sm:items-center gap-1 shadow-inner"
            role="group"
            aria-label="Institution Switcher"
          >
            <button
              type="button"
              onClick={() => handleSelectCampus("sbp")}
              className={`transition-all duration-300 flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                selectedCampus === "sbp"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <School className="w-4 h-4" />
              <span>Savitri Bai Phule GP</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectCampus("bhilihili")}
              className={`transition-all duration-300 flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                selectedCampus === "bhilihili"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
              }`}
            >
              <Landmark className="w-4 h-4" />
              <span>GP Bhilihili</span>
            </button>
          </div>

          {/* Anchor Links */}
          <nav
            aria-label="Section Navigation"
            className="w-full md:w-auto overflow-x-auto no-scrollbar flex items-center gap-1.5 py-1 text-xs font-medium text-slate-600"
          >
            {[
              { id: "overview-section", label: "Overview" },
              { id: "principal-section", label: "Principal" },
              { id: "departments-section", label: "Departments" },
              { id: "facilities-section", label: "Facilities" },
              ...(galleryItems.length > 0
                ? [{ id: "gallery-section", label: "Gallery" }]
                : []),
              { id: "milestones-section", label: "Milestones" },
              { id: "contact-section", label: "Contact" },
              { id: "sources-section", label: "Sources" },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="px-3 py-1.5 rounded-full hover:bg-slate-100 hover:text-blue-600 whitespace-nowrap transition-colors no-underline"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <main className="w-full relative overflow-hidden flex-1">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
          {/* LOADING STATE */}
          {isLoading && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-sm"
            >
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-600">
                Loading campus profile...
              </p>
            </div>
          )}

          {/* ERROR STATE */}
          {!isLoading && error && (
            <div
              role="alert"
              className="rounded-3xl bg-red-50 border border-red-200 p-10 text-center"
            >
              <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-red-900 mb-1">
                Unable to load institution profile
              </h2>
              <p className="text-sm text-red-700 max-w-lg mx-auto mb-5">
                {error}
              </p>
              <button
                type="button"
                onClick={() => void loadInstitution(activeInstitutionSlug)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* EMPTY STATE (unexpected null payload after 200) */}
          {!isLoading && !error && !institution && (
            <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center">
              <p className="text-sm text-slate-600">
                No institutional profile data is currently available for this campus.
              </p>
            </div>
          )}

          {/* LOADED INSTITUTION CONTENT */}
          {!isLoading && !error && institution && (
            <AnimatePresence mode="wait">
              <motion.div
                key={institution._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-10"
              >
                {/* SECTION 1: HERO / INSTITUTION IDENTITY */}
                <section
                  id="overview-section"
                  className="scroll-mt-40 relative rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden p-6 sm:p-10 lg:p-12"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Left Column */}
                    <div className="lg:col-span-7 space-y-5">
                      <div className="flex flex-wrap items-center gap-2">
                        {institution.affiliation && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                            Affiliated: {institution.affiliation}
                          </span>
                        )}
                        {institution.approvalDetails && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 text-cyan-800 text-xs font-semibold border border-cyan-200">
                            <Award className="w-3.5 h-3.5 text-cyan-600" />
                            Approved: {institution.approvalDetails}
                          </span>
                        )}
                        {institution.institutionType && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
                            <Landmark className="w-3.5 h-3.5 text-slate-500" />
                            {institution.institutionType}
                          </span>
                        )}
                      </div>

                      <div>
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                          {institution.name}
                        </h1>
                        {institution.heroTagline && (
                          <p className="text-lg text-blue-600 font-semibold mt-2">
                            {institution.heroTagline}
                          </p>
                        )}
                      </div>

                      {institution.description && (
                        <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
                          {institution.description}
                        </p>
                      )}

                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <a
                          href="#departments-section"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold shadow-sm hover:bg-blue-700 transition-colors no-underline"
                        >
                          <span>Explore Departments</span>
                          <ArrowDown className="w-4 h-4" />
                        </a>
                        <Link
                          href={`/search?institution=${encodeURIComponent(institution.slug)}`}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors text-sm font-semibold border border-slate-200 no-underline"
                        >
                          <Users className="w-4 h-4 text-slate-600" />
                          <span>Campus Alumni Directory</span>
                        </Link>
                      </div>

                      {/* Official Meta Strip */}
                      <div className="pt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 border-t border-slate-100">
                        {institution.institutionCode && (
                          <div className="font-medium">
                            Institute Code:{" "}
                            <span className="font-bold text-slate-900 tabular-nums">
                              {institution.institutionCode}
                            </span>
                          </div>
                        )}
                        {institution.institutionCode && institution.locationLabel && (
                          <span className="text-slate-300">•</span>
                        )}
                        {institution.locationLabel && (
                          <div className="inline-flex items-center gap-1 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{institution.locationLabel}</span>
                          </div>
                        )}
                        {verification?.verifiedAt && (
                          <>
                            <span className="text-slate-300">•</span>
                            <div className="inline-flex items-center gap-1 font-medium text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Source verified: {verification.verifiedAt}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Authorized Campus Gallery OR Neutral Summary Panel */}
                    <div className="lg:col-span-5 w-full">
                      {galleryItems.length > 0 ? (
                        <div className="relative w-full h-80 sm:h-96 rounded-3xl overflow-hidden shadow-md border border-slate-200 bg-slate-900">
                          <img
                            src={galleryItems[currentSlide % galleryItems.length].src}
                            alt={galleryItems[currentSlide % galleryItems.length].title}
                            className="w-full h-full object-cover"
                          />
                          {galleryItems.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setCurrentSlide(
                                    (prev) =>
                                      (prev - 1 + galleryItems.length) %
                                      galleryItems.length
                                  )
                                }
                                aria-label="Previous campus photo"
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                              >
                                <ChevronLeft className="w-5 h-5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setCurrentSlide((prev) => (prev + 1) % galleryItems.length)
                                }
                                aria-label="Next campus photo"
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
                              >
                                <ChevronRight className="w-5 h-5" />
                              </button>
                            </>
                          )}
                          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-slate-950/90 to-transparent text-white">
                            <span className="text-[11px] uppercase tracking-wider text-cyan-300 font-semibold">
                              {galleryItems[currentSlide % galleryItems.length].badge}
                            </span>
                            <p className="text-sm font-bold mt-0.5">
                              {galleryItems[currentSlide % galleryItems.length].title}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-3xl bg-slate-50 border border-slate-200 p-7 space-y-5">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                              {selectedCampus === "sbp" ? (
                                <School className="w-6 h-6" />
                              ) : (
                                <Landmark className="w-6 h-6" />
                              )}
                            </div>
                            <div>
                              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block">
                                Institutional Snapshot
                              </span>
                              <h2 className="text-base font-bold text-slate-900">
                                {institution.shortName}
                              </h2>
                            </div>
                          </div>

                          <dl className="divide-y divide-slate-200/80 text-sm">
                            {institution.institutionCode && (
                              <div className="py-2.5 flex items-center justify-between gap-4">
                                <dt className="text-slate-500">Institute Code</dt>
                                <dd className="font-bold text-slate-900 tabular-nums">
                                  {institution.institutionCode}
                                </dd>
                              </div>
                            )}
                            <div className="py-2.5 flex items-center justify-between gap-4">
                              <dt className="text-slate-500">Established</dt>
                              <dd className="font-bold text-slate-900 tabular-nums">
                                {institution.establishedYear}
                              </dd>
                            </div>
                            {seatIntake?.total != null && (
                              <div className="py-2.5 flex items-center justify-between gap-4">
                                <dt className="text-slate-500">Published Intake</dt>
                                <dd className="font-bold text-slate-900 tabular-nums">
                                  {seatIntake.total} seats
                                </dd>
                              </div>
                            )}
                            {institution.reportedFacultyStaffCount != null && (
                              <div className="py-2.5 flex items-center justify-between gap-4">
                                <dt className="text-slate-500">Reported Faculty &amp; Staff</dt>
                                <dd className="font-bold text-slate-900 tabular-nums">
                                  {institution.reportedFacultyStaffCount}
                                </dd>
                              </div>
                            )}
                            <div className="py-2.5 flex items-center justify-between gap-4">
                              <dt className="text-slate-500">Published Alumni Records</dt>
                              <dd className="font-bold text-blue-700 tabular-nums">
                                {publishedAlumniCount}
                              </dd>
                            </div>
                          </dl>

                          <p className="text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
                            <Images className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span>
                              No authorized campus photographs are currently published for{" "}
                              {institution.shortName}.
                            </span>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* SECTION 2: VERIFIED STATS STRIP */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                  <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Established
                      </span>
                      <Clock className="w-4 h-4 text-blue-600" />
                    </div>
                    <p className="text-3xl font-black text-slate-900 mt-3 tabular-nums">
                      {institution.establishedYear}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {institution.institutionType || "Government institute"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Core Departments
                      </span>
                      <Layers className="w-4 h-4 text-blue-600" />
                    </div>
                    <p className="text-3xl font-black text-slate-900 mt-3 tabular-nums">
                      {institution.coreDepartmentCount ?? coreDepartments.length}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Published diploma programmes
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Published Intake
                      </span>
                      <GraduationCap className="w-4 h-4 text-blue-600" />
                    </div>
                    <p className="text-3xl font-black text-slate-900 mt-3 tabular-nums">
                      {seatIntake?.total != null ? seatIntake.total : "—"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {seatIntake?.regular != null && seatIntake?.lateral != null
                        ? `${seatIntake.regular} regular + ${seatIntake.lateral} lateral`
                        : "Per college seat matrix"}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Faculty &amp; Staff
                      </span>
                      <Users className="w-4 h-4 text-blue-600" />
                    </div>
                    <p className="text-3xl font-black text-slate-900 mt-3 tabular-nums">
                      {institution.reportedFacultyStaffCount ?? "—"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      College-reported total
                    </p>
                  </div>
                </section>

                {/* Legacy Alumni Attribution Notice (transparent, never fabricated) */}
                {publishedAlumniCount === 0 && unassignedLegacyAlumniCount > 0 && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
                    <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <p>
                      Currently <strong>0</strong> approved alumni profiles are explicitly linked to{" "}
                      <strong>{institution.shortName}</strong>. There are{" "}
                      <strong className="tabular-nums">{unassignedLegacyAlumniCount}</strong>{" "}
                      published legacy alumni records in the shared directory awaiting campus
                      attribution; they are not automatically assigned to either campus.
                    </p>
                  </div>
                )}

                {/* SECTION 3: PRINCIPAL */}
                {principal?.name && (
                  <section
                    id="principal-section"
                    className="scroll-mt-40 rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold uppercase tracking-wider">
                          <UserCheck className="w-3.5 h-3.5" />
                          Head of Institution
                        </span>
                        <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
                          Principal
                        </h2>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-col md:flex-row items-start gap-6">
                      <div className="w-20 h-20 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
                        <UserCheck className="w-9 h-9" />
                      </div>
                      <div className="flex-1 space-y-3">
                        <div>
                          <h3 className="text-xl font-bold text-slate-900">
                            {principal.name}
                          </h3>
                          {principal.title && (
                            <p className="text-sm font-semibold text-blue-600">
                              {principal.title}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 text-xs">
                          {principal.qualification && (
                            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200 font-medium">
                              Qualification: {principal.qualification}
                            </span>
                          )}
                          {principal.specialization && (
                            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-medium">
                              Specialization: {principal.specialization}
                            </span>
                          )}
                        </div>

                        {(principal.email || principal.phone) && (
                          <div className="flex flex-wrap items-center gap-5 pt-2 text-sm text-slate-700">
                            {principal.phone && (
                              <a
                                href={`tel:${principal.phone}`}
                                className="inline-flex items-center gap-2 hover:text-blue-600 no-underline text-slate-700"
                              >
                                <Phone className="w-4 h-4 text-slate-400" />
                                <span className="font-medium tabular-nums">
                                  {principal.phone}
                                </span>
                              </a>
                            )}
                            {principal.email && (
                              <a
                                href={`mailto:${principal.email}`}
                                className="inline-flex items-center gap-2 text-blue-600 hover:underline no-underline"
                              >
                                <Mail className="w-4 h-4" />
                                <span className="font-medium">{principal.email}</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {/* SECTION 4: DEPARTMENTS (STRICTLY CAMPUS-SCOPED) */}
                <section id="departments-section" className="scroll-mt-40 space-y-6">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs uppercase tracking-wider mb-2 font-semibold">
                        <BookOpen className="w-3.5 h-3.5" />
                        Campus Programmes
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        Academic Departments ({coreDepartments.length})
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        Only programmes published for {institution.shortName} are shown here.
                        Codes reflect the published college seat matrix.
                      </p>
                    </div>
                  </div>

                  {coreDepartments.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                      No active diploma departments are currently listed for this campus.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {coreDepartments.map((dept) => {
                        const { Icon, boxClass } = getDepartmentIcon(dept.slug);
                        const hasSeats =
                          dept.regularIntake != null && dept.lateralIntake != null;
                        return (
                          <div
                            key={dept._id}
                            className="rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-7 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                <span
                                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${boxClass}`}
                                >
                                  <Icon className="w-6 h-6" />
                                </span>
                                {hasSeats && (
                                  <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 tabular-nums">
                                    {dept.regularIntake} Regular + {dept.lateralIntake} Lateral
                                  </span>
                                )}
                              </div>

                              <h3 className="text-xl font-bold text-slate-900 mb-2">
                                {dept.name}
                              </h3>

                              {dept.description && (
                                <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                                  {dept.description}
                                </p>
                              )}

                              <div className="flex flex-wrap gap-2 text-xs mb-4">
                                {dept.regularProgramCode && (
                                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-100 font-medium tabular-nums">
                                    Regular Code: {dept.regularProgramCode}
                                  </span>
                                )}
                                {dept.lateralProgramCode && (
                                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-100 font-medium tabular-nums">
                                    Lateral Code: {dept.lateralProgramCode}
                                  </span>
                                )}
                                {dept.introducedYear != null && (
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 font-medium tabular-nums">
                                    Introduced: {dept.introducedYear}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                              <span className="text-xs text-slate-500 tabular-nums">
                                Published Alumni:{" "}
                                <strong className="text-slate-900">
                                  {dept.publishedAlumniCount ?? 0}
                                </strong>
                                {dept.faculty && dept.faculty.length > 0 && (
                                  <>
                                    {" "}
                                    • Listed Faculty:{" "}
                                    <strong className="text-slate-900">
                                      {dept.faculty.length}
                                    </strong>
                                  </>
                                )}
                              </span>
                              <Link
                                href={`/institution/${encodeURIComponent(
                                  institution.slug
                                )}/departments/${encodeURIComponent(dept.slug)}`}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors no-underline shrink-0"
                              >
                                <span>View Details</span>
                                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Unconfirmed / Historical Programmes (e.g., PG Diploma in Drone Technology) */}
                  {secondaryDepartments.length > 0 && (
                    <div className="space-y-3">
                      {secondaryDepartments.map((dept) => (
                        <div
                          key={dept._id}
                          className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                              <Plane className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-bold text-slate-900">
                                  {dept.name}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full bg-white text-amber-800 text-[11px] font-semibold border border-amber-300">
                                  Current Intake Unconfirmed
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-700 mt-1">
                                {dept.admissionStatusNote || dept.description}
                              </p>
                            </div>
                          </div>
                          <Link
                            href={`/institution/${encodeURIComponent(
                              institution.slug
                            )}/departments/${encodeURIComponent(dept.slug)}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 no-underline shrink-0"
                          >
                            <span>View Programme</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* SECTION 5: FACILITIES (VERIFIED GENERAL DESCRIPTIONS ONLY) */}
                {institution.facilities && institution.facilities.length > 0 && (
                  <section id="facilities-section" className="scroll-mt-40 space-y-5">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-50 text-cyan-800 text-xs font-semibold uppercase tracking-wider">
                        <Building2 className="w-3.5 h-3.5 text-cyan-600" />
                        General Facilities
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                        Campus Facilities
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        Only general facility descriptions supported by official college portals
                        are displayed. Unverified capacities and equipment counts are omitted.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {institution.facilities.map((facility, idx) => (
                        <div
                          key={facility._id || `${facility.name}-${idx}`}
                          className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs"
                        >
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold mb-3">
                            {facility.category || "Facility"}
                          </span>
                          <h3 className="text-base font-bold text-slate-900 mb-2">
                            {facility.name}
                          </h3>
                          {facility.description && (
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                              {facility.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* SECTION 6: CAMPUS GALLERY (ONLY WHEN AUTHENTIC CAMPUS-SCOPED PHOTOS EXIST) */}
                {galleryItems.length > 0 && (
                  <section id="gallery-section" className="scroll-mt-40 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold uppercase tracking-wider">
                          <Images className="w-3.5 h-3.5" />
                          Campus Photographs
                        </span>
                        <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
                          {institution.shortName} Gallery
                        </h2>
                      </div>
                      {galleryCategories.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setGalleryFilter("all")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              galleryFilter === "all"
                                ? "bg-blue-600 text-white"
                                : "text-slate-600 hover:bg-slate-200/60"
                            }`}
                          >
                            All
                          </button>
                          {galleryCategories.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setGalleryFilter(cat)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                                galleryFilter === cat
                                  ? "bg-blue-600 text-white"
                                  : "text-slate-600 hover:bg-slate-200/60"
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {filteredGallery.map((img) => (
                        <div
                          key={img.id}
                          className="group relative rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 aspect-[4/3]"
                        >
                          <img
                            src={img.src}
                            alt={img.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/20 to-transparent flex flex-col justify-end p-4 text-white">
                            <span className="text-[11px] uppercase tracking-wider text-cyan-300 font-bold">
                              {img.badge}
                            </span>
                            <span className="text-sm font-bold mt-0.5">{img.title}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* SECTION 7: MILESTONES */}
                {institution.milestones && institution.milestones.length > 0 && (
                  <section
                    id="milestones-section"
                    className="scroll-mt-40 rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-xs"
                  >
                    <h2 className="text-2xl font-extrabold text-slate-900 mb-6">
                      Verified Institutional Milestones
                    </h2>
                    <div className="space-y-4">
                      {institution.milestones.map((m, idx) => (
                        <div
                          key={m._id || `${m.year}-${idx}`}
                          className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200"
                        >
                          <span className="text-sm font-bold text-blue-600 tabular-nums">
                            {m.year}
                          </span>
                          <h3 className="text-base font-bold text-slate-900 mt-0.5">
                            {m.title}
                          </h3>
                          {m.description && (
                            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                              {m.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* SECTION 8: CONTACT & DISCREPANCIES */}
                <section
                  id="contact-section"
                  className="scroll-mt-40 rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-xs"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 mb-6 border-b border-slate-100 gap-4">
                    <div>
                      <span className="text-xs text-blue-600 uppercase tracking-wider font-bold">
                        Official Contact
                      </span>
                      <h2 className="text-2xl font-extrabold text-slate-900 mt-1">
                        Contact Details
                      </h2>
                    </div>
                    {mapsHref && (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-blue-700 hover:bg-slate-200 text-xs font-semibold border border-slate-200 no-underline"
                      >
                        <MapPin className="w-4 h-4" />
                        <span>View Map</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {institution.address && (
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center gap-2 text-blue-600 text-xs font-bold uppercase tracking-wider">
                          <MapPin className="w-4 h-4" />
                          <span>Campus Address</span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 leading-relaxed">
                          {institution.address}
                        </p>
                        {institution.addressNote && (
                          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                            {institution.addressNote}
                          </p>
                        )}
                      </div>
                    )}

                    {(institution.contactPhone || institution.contactEmail) && (
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                        <div className="flex items-center gap-2 text-blue-600 text-xs font-bold uppercase tracking-wider">
                          <Phone className="w-4 h-4" />
                          <span>Phone &amp; Email</span>
                        </div>
                        {institution.contactPhone && (
                          <div className="flex items-center gap-2 text-sm text-slate-900">
                            <Phone className="w-4 h-4 text-slate-400" />
                            <a
                              href={`tel:${institution.contactPhone}`}
                              className="font-semibold text-slate-900 hover:text-blue-600 no-underline tabular-nums"
                            >
                              {institution.contactPhone}
                            </a>
                          </div>
                        )}
                        {institution.contactEmail && (
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                            <a
                              href={`mailto:${institution.contactEmail}`}
                              className="font-semibold text-blue-600 hover:underline break-all no-underline"
                            >
                              {institution.contactEmail}
                            </a>
                          </div>
                        )}
                        {institution.officeHours && (
                          <div className="flex items-center gap-2 text-xs text-slate-600 pt-2 border-t border-slate-200">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{institution.officeHours}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {websiteHref && (
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center gap-2 text-blue-600 text-xs font-bold uppercase tracking-wider">
                          <Globe className="w-4 h-4" />
                          <span>Official Website</span>
                        </div>
                        <a
                          href={websiteHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:underline break-all no-underline"
                        >
                          <span>{institution.website}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      </div>
                    )}
                  </div>
                </section>

                {/* SECTION 9: OFFICIAL SOURCE VERIFICATION & NOTES */}
                {verification &&
                  ((verification.sourceUrls && verification.sourceUrls.length > 0) ||
                    (verification.notes && verification.notes.length > 0)) && (
                    <section
                      id="sources-section"
                      className="scroll-mt-40 rounded-3xl bg-slate-100/80 border border-slate-200 p-6 sm:p-7 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-slate-900">
                          Data Sources &amp; Verification Notes
                        </h2>
                        {verification.verifiedAt && (
                          <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-600">
                            Verified: {verification.verifiedAt}
                          </span>
                        )}
                      </div>

                      {verification.notes && verification.notes.length > 0 && (
                        <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-5">
                          {verification.notes.map((note, idx) => (
                            <li key={idx}>{note}</li>
                          ))}
                        </ul>
                      )}

                      {verification.sourceUrls && verification.sourceUrls.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {verification.sourceUrls.map((url) => {
                            const safe = formatSafeUrl(url);
                            if (!safe) return null;
                            const label = safe.replace(/^https?:\/\/(www\.)?/, "").slice(0, 48);
                            return (
                              <a
                                key={safe}
                                href={safe}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-blue-700 hover:border-blue-300 no-underline"
                              >
                                <span>{label}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  )}

                {/* SECTION 10: ALUMNI CTA BANNER */}
                <AlumniCtaBanner institutionSlug={institution.slug} />
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </main>
    </div>
  );
}
