"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { institutionApi } from "@/lib/api";
import type { Department, Institution } from "@/types";
import {
  INSTITUTION_KEY_TO_SLUG,
  INSTITUTION_SLUG_TO_KEY,
  type InstitutionKey,
  type InstitutionSlug,
} from "./institutionRouting";
import InstitutionHero, {
  type BlueprintDeptKey,
  type CampusLandmark,
} from "./InstitutionHero";
import InstitutionMetricsBar from "./InstitutionMetricsBar";
import InstitutionDepartmentCard from "./InstitutionDepartmentCard";
import InstitutionCampusInfo from "./InstitutionCampusInfo";
import {
  AlertCircle,
  Building2,
  Landmark,
  Loader2,
  Plane,
  RefreshCw,
  Terminal,
  Wrench,
  Zap,
} from "lucide-react";

const CAMPUS_QUERY_TO_KEY: Record<string, InstitutionKey> = {
  "sbp-gp": "sbp",
  "sbp-azamgarh": "sbp",
  sbp: "sbp",
  "gp-bhilihili": "bhilihili",
  bhilihili: "bhilihili",
};

const CAMPUS_KEY_TO_QUERY: Record<InstitutionKey, string> = {
  sbp: "sbp-gp",
  bhilihili: "gp-bhilihili",
};

const CAMPUS_FALLBACK_IMAGES: Record<InstitutionKey, string> = {
  sbp: "/images/Gemini_Generated_Image_cd4c31d6a05bb881.png",
  bhilihili: "/images/gp-bhilihili-campus.jpg",
};

const CAMPUS_LANDMARKS: Record<InstitutionKey, CampusLandmark[]> = {
  sbp: [
    {
      x: 52,
      y: 38,
      title: "Main Academic Block",
      desc: "Central administrative & lecture wing established in 1963 at Harra Ki Chungi, Azamgarh.",
    },
    {
      x: 28,
      y: 62,
      title: "Engineering Workshops",
      desc: "Core practical laboratories serving Civil, Electrical, Electronics, and Mechanical diploma branches.",
    },
    {
      x: 74,
      y: 54,
      title: "Campus Lawn & Flag Plaza",
      desc: "Ceremonial forecourt hosting convocation assemblies, technical fests, and alumni meets.",
    },
  ],
  bhilihili: [
    {
      x: 50,
      y: 44,
      title: "Academic & Administrative Wing",
      desc: "Primary BTEUP diploma teaching block and faculty offices at Bhilihili, Tarwa.",
    },
    {
      x: 26,
      y: 58,
      title: "Technical Labs & Library",
      desc: "Hands-on engineering workshops, departmental laboratories, and central reference library.",
    },
    {
      x: 76,
      y: 60,
      title: "Student Grounds & Entry",
      desc: "Main campus approach and open grounds connecting classrooms and residential facilities.",
    },
  ],
};

const BLUEPRINT_DEPT_SLUGS = new Set<BlueprintDeptKey>([
  "civil",
  "electrical",
  "electronics",
  "mechanical",
]);

function toBlueprintDeptKey(slug: string): BlueprintDeptKey | null {
  return BLUEPRINT_DEPT_SLUGS.has(slug as BlueprintDeptKey)
    ? (slug as BlueprintDeptKey)
    : null;
}

const CAMPUS_FALLBACK_COPY: Record<
  InstitutionKey,
  {
    code: string;
    description: string;
    mapQuery: string;
    leadershipNote: string;
    defaultBranches: number;
    defaultIntake: number;
    defaultFaculty: number;
  }
> = {
  sbp: {
    code: "4411",
    description:
      "Government technical diploma institute under DTE, Uttar Pradesh offering core three-year engineering diploma programmes since 1963.",
    mapQuery:
      "Savitri Bai Phule Government Polytechnic, Harra Ki Chungi, Azamgarh, Uttar Pradesh 276001",
    leadershipNote:
      "Leading technical diploma education, academic standards, and student career readiness at Savitri Bai Phule Government Polytechnic, Azamgarh.",
    defaultBranches: 4,
    defaultIntake: 328,
    defaultFaculty: 40,
  },
  bhilihili: {
    code: "4448",
    description:
      "Government technical diploma institute in Tarwa, Azamgarh preparing skilled engineers across core diploma disciplines under BTEUP.",
    mapQuery:
      "Government Polytechnic Bhilihili, Tarwa, Azamgarh, Uttar Pradesh",
    leadershipNote:
      "Guiding academic excellence, practical engineering training, and institutional growth at Government Polytechnic Bhilihili, Azamgarh.",
    defaultBranches: 3,
    defaultIntake: 246,
    defaultFaculty: 18,
  },
};

function getDepartmentVisual(slug: string) {
  switch (slug) {
    case "civil":
      return {
        Icon: Landmark,
        badgeClass: "bg-sky-50 text-sky-700 border border-sky-100",
      };
    case "electrical":
      return {
        Icon: Zap,
        badgeClass: "bg-amber-50 text-amber-700 border border-amber-100",
      };
    case "electronics":
      return {
        Icon: Terminal,
        badgeClass: "bg-violet-50 text-violet-700 border border-violet-100",
      };
    case "mechanical":
      return {
        Icon: Wrench,
        badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-100",
      };
    case "drone-technology":
      return {
        Icon: Plane,
        badgeClass: "bg-cyan-50 text-cyan-700 border border-cyan-100",
      };
    default:
      return {
        Icon: Building2,
        badgeClass: "bg-stone-100 text-stone-700 border border-stone-200",
      };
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

function getInitials(name?: string): string {
  if (!name) return "PR";
  const cleaned = name
    .replace(/^(mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?|shri)\s+/i, "")
    .replace(/\([^)]*\)/g, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function sortCoreDepartments(departments: Department[]): Department[] {
  const active = departments.filter(
    (d) => (d.admissionStatus || "ACTIVE") === "ACTIVE"
  );
  const preferredOrder = ["civil", "electrical", "electronics", "mechanical"];
  return [...active].sort((a, b) => {
    const ia = preferredOrder.indexOf(a.slug);
    const ib = preferredOrder.indexOf(b.slug);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.name.localeCompare(b.name);
  });
}

export default function InstitutionPage({
  initialInstitutionSlug,
}: {
  initialInstitutionSlug?: InstitutionSlug;
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const resolveInitialCampus = (): InstitutionKey => {
    const campusParam = searchParams?.get("campus")?.trim().toLowerCase();
    if (campusParam && CAMPUS_QUERY_TO_KEY[campusParam]) {
      return CAMPUS_QUERY_TO_KEY[campusParam];
    }
    if (initialInstitutionSlug) {
      return INSTITUTION_SLUG_TO_KEY[initialInstitutionSlug];
    }
    return "sbp";
  };

  const [selectedCampus, setSelectedCampus] =
    useState<InstitutionKey>(resolveInitialCampus);
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlightedDept, setHighlightedDept] = useState<{
    key: BlueprintDeptKey;
    name: string;
  } | null>(null);
  const reqIdRef = useRef(0);

  // Sync if URL query ?campus=... or route slug changes externally
  useEffect(() => {
    const campusParam = searchParams?.get("campus")?.trim().toLowerCase();
    if (campusParam && CAMPUS_QUERY_TO_KEY[campusParam]) {
      setSelectedCampus(CAMPUS_QUERY_TO_KEY[campusParam]);
      return;
    }
    if (initialInstitutionSlug) {
      setSelectedCampus(INSTITUTION_SLUG_TO_KEY[initialInstitutionSlug]);
    }
  }, [initialInstitutionSlug, searchParams]);

  const activeInstitutionSlug = INSTITUTION_KEY_TO_SLUG[selectedCampus];

  const loadInstitution = useCallback(
    async (slug: InstitutionSlug, signal?: AbortSignal) => {
      const reqId = ++reqIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const res = await institutionApi.getBySlug(slug, signal);
        if (reqId !== reqIdRef.current || signal?.aborted) return;
        setInstitution(res.data || null);
      } catch (err) {
        if ((err as Error)?.name === "AbortError" || signal?.aborted) return;
        if (reqId !== reqIdRef.current) return;
        setInstitution(null);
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
    const campusQuery = CAMPUS_KEY_TO_QUERY[campus];
    if (pathname?.startsWith("/institution/") && pathname !== "/institution") {
      router.replace(
        `/institution/${INSTITUTION_KEY_TO_SLUG[campus]}?campus=${campusQuery}`,
        { scroll: false }
      );
    } else {
      router.replace(`/institution?campus=${campusQuery}`, { scroll: false });
    }
  };

  const fallbackMeta = CAMPUS_FALLBACK_COPY[selectedCampus];
  const coreDepartments = sortCoreDepartments(institution?.departments || []);
  const seatIntake = institution?.publishedSeatIntake;
  const principal = institution?.principalDetails;
  const websiteHref = formatSafeUrl(institution?.website);
  const principalPhoto = formatSafeUrl(principal?.photo);

  const heroImageUrl =
    formatSafeUrl(institution?.campusImages?.[0]?.url) ||
    CAMPUS_FALLBACK_IMAGES[selectedCampus];

  const institutionCode = institution?.institutionCode || fallbackMeta.code;
  const establishedYear =
    institution?.establishedYear || (selectedCampus === "sbp" ? 1963 : 2010);
  const coreBranchCount =
    coreDepartments.length ||
    institution?.coreDepartmentCount ||
    fallbackMeta.defaultBranches;
  const annualIntake = seatIntake?.total ?? fallbackMeta.defaultIntake;
  const facultyCount =
    institution?.reportedFacultyStaffCount ?? fallbackMeta.defaultFaculty;

  const mapQuery = encodeURIComponent(
    institution?.address || fallbackMeta.mapQuery
  );
  const mapEmbedUrl = `https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  const directionsUrl =
    formatSafeUrl(institution?.googleMapsUrl) ||
    `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  const contactPhone = institution?.contactPhone || principal?.phone || "";
  const contactEmail = institution?.contactEmail || principal?.email || "";

  const heroData = institution
    ? {
      id: institution._id || activeInstitutionSlug,
      code: institutionCode,
      name: institution.name,
      estYear: establishedYear,
      description: fallbackMeta.description,
      locationLabel:
        selectedCampus === "sbp"
          ? "Harra Ki Chungi, Azamgarh"
          : "Tarwa, Azamgarh, UP",
      campusImage: heroImageUrl,
      directoryHref: `/search?institution=${encodeURIComponent(
        activeInstitutionSlug
      )}`,
      landmarks: CAMPUS_LANDMARKS[selectedCampus],
    }
    : null;

  return (
    <div className="min-h-screen bg-[#EBE7E2] text-slate-900 flex flex-col font-sans">
      <main className="w-full flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-10">
          {/* 1. SINGLE CENTERED SEGMENTED CAMPUS TOGGLE PILL */}
          <div className="flex justify-center">
            <div
              role="group"
              aria-label="Institution Switcher"
              className="inline-flex items-center gap-1 bg-white/90 border border-stone-200/80 rounded-full p-1.5 shadow-sm"
            >
              <button
                type="button"
                aria-pressed={selectedCampus === "sbp"}
                onClick={() => handleSelectCampus("sbp")}
                className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${selectedCampus === "sbp"
                  ? "bg-[#1C2117] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
                  }`}
              >
                {selectedCampus === "sbp" && (
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
                  />
                )}
                <span>Savitri Bai Phule GP</span>
              </button>

              <button
                type="button"
                aria-pressed={selectedCampus === "bhilihili"}
                onClick={() => handleSelectCampus("bhilihili")}
                className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${selectedCampus === "bhilihili"
                  ? "bg-[#1C2117] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-950"
                  }`}
              >
                {selectedCampus === "bhilihili" && (
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
                  />
                )}
                <span>GP Bhilihili</span>
              </button>
            </div>
          </div>

          {/* LOADING STATE */}
          {isLoading && !institution && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-3xl bg-white border border-stone-200/70 p-12 text-center shadow-sm"
            >
              <Loader2 className="w-8 h-8 text-[#313607] animate-spin mx-auto mb-3" />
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
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* LOADED CONTENT WITH 200ms FADE TRANSITION */}
          {!error && institution && (
            <AnimatePresence mode="wait">
              <motion.div
                key={institution._id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="space-y-12"
              >
                {/* 2. SPLIT ARCHITECTURAL HERO + UNIFIED METRIC BAR */}
                <div className="space-y-4">
                  {heroData && (
                    <InstitutionHero
                      institution={heroData}
                      highlightedDeptKey={highlightedDept?.key ?? null}
                      highlightedDeptName={highlightedDept?.name ?? null}
                    />
                  )}

                  {/* Architectural Metric Cards */}
                  <InstitutionMetricsBar
                    campusKey={selectedCampus}
                    establishedYear={establishedYear}
                    coreBranchCount={coreBranchCount}
                    annualIntake={annualIntake}
                    facultyCount={facultyCount}
                    onExploreDepartments={() => {
                      document
                        .getElementById("departments")
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  />
                </div>

                {/* 3. CLEAN 2x2 ACADEMIC DEPARTMENTS GRID */}
                <section id="departments" className="scroll-mt-24">
                  <div className="mb-6">
                    <h2 className="text-xl sm:text-2xl font-bold text-[#1C2117] tracking-tight">
                      Academic Departments ({coreDepartments.length})
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Three-year BTEUP diploma programmes • Select a branch for
                      faculty &amp; alumni
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {coreDepartments.map((dept, index) => {
                      const { Icon } = getDepartmentVisual(dept.slug);
                      const totalSeats = dept.totalIntake ?? dept.intake ?? 82;
                      const blueprintKey = toBlueprintDeptKey(dept.slug);

                      return (
                        <InstitutionDepartmentCard
                          key={dept._id || dept.slug}
                          href={`/institution/${activeInstitutionSlug}/departments/${dept.slug}`}
                          name={dept.name}
                          totalSeats={totalSeats}
                          regularSeats={75}
                          lateralSeats={7}
                          Icon={Icon}
                          index={index}
                          onMouseEnter={() => {
                            if (blueprintKey) {
                              setHighlightedDept({
                                key: blueprintKey,
                                name: dept.name,
                              });
                            }
                          }}
                          onMouseLeave={() => setHighlightedDept(null)}
                        />
                      );
                    })}
                  </div>
                </section>

                {/* 4 & 5. INTERACTIVE DOSE CAMPUS FACILITIES, LEADERSHIP & CONTACT */}
                <InstitutionCampusInfo
                  campusName={institution.name}
                  campusCode={institutionCode}
                  principalName={principal?.name || "Principal"}
                  principalTitle={principal?.title || "Principal"}
                  principalQualification={principal?.qualification}
                  principalInitials={getInitials(principal?.name)}
                  principalPhoto={principalPhoto}
                  principalPhone={principal?.phone}
                  principalEmail={principal?.email}
                  leadershipNote={fallbackMeta.leadershipNote}
                  address={institution.address}
                  contactPhone={contactPhone}
                  contactEmail={contactEmail}
                  websiteHref={websiteHref}
                  mapEmbedUrl={mapEmbedUrl}
                  directionsUrl={directionsUrl}
                />
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </main>
    </div>
  );
}
