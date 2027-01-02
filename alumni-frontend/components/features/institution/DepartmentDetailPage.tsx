"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { institutionApi } from "@/lib/api";
import type { Department, DepartmentMetrics, Institution } from "@/types";
import {
  INSTITUTION_DISPLAY_META,
  type DepartmentSlug,
  type InstitutionSlug,
} from "./institutionRouting";
import FacultyProfileCard, {
  type FacultyProfileMeta,
} from "./FacultyProfileCard";
import {
  Compass,
  Cpu,
  Terminal,
  Wrench,
  Building2,
  Users,
  ShieldCheck,
  CheckCircle2,
  Award,
  ArrowRight,
  ChevronRight,
  BookOpen,
  GraduationCap,
  Info,
  AlertCircle,
  Loader2,
  RefreshCw,
  ExternalLink,
  Mail,
  UserCheck,
} from "lucide-react";

export type { DepartmentSlug };

function getDeptIcon(slug: string) {
  switch (slug) {
    case "civil":
      return Building2;
    case "electrical":
      return Cpu;
    case "electronics":
      return Terminal;
    case "mechanical":
      return Wrench;
    case "drone-technology":
      return Compass;
    default:
      return BookOpen;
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
  if (!name) return "F";
  const cleaned = name
    .replace(/^(mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?|shri)\s+/i, "")
    .replace(/\([^)]*\)/g, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "F";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function DepartmentDetailPage({
  initialSlug,
  institutionSlug = "sbp-azamgarh",
}: {
  initialSlug: DepartmentSlug;
  institutionSlug?: InstitutionSlug;
}) {
  const router = useRouter();
  const [selectedDept, setSelectedDept] = useState<DepartmentSlug>(initialSlug);
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [department, setDepartment] = useState<Department | null>(null);
  const [siblingDepartments, setSiblingDepartments] = useState<Department[]>([]);
  const [metrics, setMetrics] = useState<DepartmentMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    setSelectedDept(initialSlug);
  }, [initialSlug]);

  const loadDepartmentDetail = useCallback(
    async (instSlug: InstitutionSlug, deptSlug: string, signal?: AbortSignal) => {
      const reqId = ++reqIdRef.current;
      setIsLoading(true);
      setError(null);
      setDepartment(null);
      setMetrics(null);

      try {
        const res = await institutionApi.getDepartmentDetail(
          instSlug,
          deptSlug,
          signal
        );
        if (reqId !== reqIdRef.current || signal?.aborted) return;
        setInstitution(res.data?.institution || null);
        setDepartment(res.data?.department || null);
        setSiblingDepartments(res.data?.siblingDepartments || []);
        setMetrics(res.data?.metrics || null);
      } catch (err) {
        if ((err as Error)?.name === "AbortError" || signal?.aborted) return;
        if (reqId !== reqIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load department details. Please try again."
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
    void loadDepartmentDetail(institutionSlug, selectedDept, controller.signal);
    return () => controller.abort();
  }, [institutionSlug, selectedDept, loadDepartmentDetail]);

  const handleSelectDept = (nextSlug: DepartmentSlug) => {
    if (nextSlug === selectedDept) return;
    setSelectedDept(nextSlug);
    router.push(`/institution/${institutionSlug}/departments/${nextSlug}`);
  };

  const fallbackMeta = INSTITUTION_DISPLAY_META[institutionSlug];
  const instName = institution?.name || fallbackMeta.name;
  const instShortName = institution?.shortName || fallbackMeta.shortName;
  const instEmail = institution?.contactEmail || fallbackMeta.contactEmail;

  const directoryFilterHref = `/search?institution=${encodeURIComponent(
    institutionSlug
  )}&department=${encodeURIComponent(selectedDept)}`;
  const registerWithInstHref = `/register?institution=${encodeURIComponent(institutionSlug)}`;

  const hasConfirmedHod =
    department?.hodConfirmationStatus === "CONFIRMED" &&
    Boolean(department?.headOfDepartment?.name);
  const facultyList = department?.faculty || [];
  const laboratories = department?.laboratories || [];
  const hasSeatBreakdown =
    department?.regularIntake != null && department?.lateralIntake != null;
  const isUnconfirmedAdmission = department?.admissionStatus === "UNCONFIRMED";
  const publishedAlumniCount = metrics?.publishedAlumniCount ?? 0;
  const unassignedDeptCount = metrics?.unassignedDepartmentAlumniCount ?? 0;

  return (
    <div className="min-h-screen bg-[#EBE7E2] text-slate-800 flex flex-col font-sans">
      {/* BREADCRUMBS */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
          <Link href="/" className="hover:text-blue-600 transition-colors no-underline">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            href={`/institution/${institutionSlug}`}
            className="hover:text-blue-600 transition-colors no-underline"
          >
            {instName}
          </Link>
          {department && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-900 font-semibold">{department.name}</span>
            </>
          )}
        </div>
      </div>

      {/* CAMPUS-SCOPED DEPARTMENT SELECTOR PILL STRIP */}
      <div className="sticky top-20 z-40 bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-bold mr-2 hidden sm:inline">
              {instShortName}:
            </span>
            {siblingDepartments.map((d) => {
              const Icon = getDeptIcon(d.slug);
              const isActive = selectedDept === d.slug;
              return (
                <button
                  key={d._id}
                  type="button"
                  onClick={() => handleSelectDept(d.slug as DepartmentSlug)}
                  className={`transition-all duration-200 flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{d.name}</span>
                </button>
              );
            })}
          </div>

          <Link
            href={directoryFilterHref}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors no-underline shrink-0"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Alumni Directory</span>
          </Link>
        </div>
      </div>

      <main className="w-full flex-1">
        {/* LOADING STATE */}
        {isLoading && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div
              role="status"
              aria-live="polite"
              className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-xs"
            >
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-600">
                Loading department details...
              </p>
            </div>
          </div>
        )}

        {/* ERROR STATE */}
        {!isLoading && error && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div
              role="alert"
              className="rounded-3xl bg-red-50 border border-red-200 p-10 text-center"
            >
              <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-red-900 mb-1">
                Unable to load department details
              </h2>
              <p className="text-sm text-red-700 max-w-lg mx-auto mb-5">{error}</p>
              <button
                type="button"
                onClick={() => void loadDepartmentDetail(institutionSlug, selectedDept)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        )}

        {/* LOADED DEPARTMENT CONTENT */}
        {!isLoading && !error && department && (
          <>
            {/* HEADER BANNER */}
            <section className="w-full bg-[#F4F1EC] border-b border-stone-300/70 py-10 lg:py-12">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-8 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-100">
                        <ShieldCheck className="w-4 h-4 text-blue-600" />
                        <span>
                          {instShortName}
                          {institution?.institutionCode
                            ? ` (Code: ${institution.institutionCode})`
                            : ""}
                        </span>
                      </span>
                      {department.courseType && (
                        <span className="inline-flex items-center px-3 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
                          {department.courseType}
                          {department.courseDuration
                            ? ` · ${department.courseDuration} Year${
                                department.courseDuration > 1 ? "s" : ""
                              }`
                            : ""}
                        </span>
                      )}
                      {isUnconfirmedAdmission && (
                        <span className="inline-flex items-center px-3 py-1 rounded-md bg-amber-50 text-amber-800 text-xs font-semibold border border-amber-200">
                          Current Intake Unconfirmed
                        </span>
                      )}
                    </div>

                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
                      {department.name}
                    </h1>

                    {department.description && (
                      <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
                        {department.description}
                      </p>
                    )}

                    {/* Verified Seat Matrix Codes & Seats */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {department.regularProgramCode && (
                        <span className="px-3.5 py-1.5 rounded-full bg-cyan-50 text-cyan-800 text-xs font-semibold border border-cyan-200 tabular-nums">
                          Regular Code ({department.programCodeSourceLabel || "Seat Matrix"}):{" "}
                          <strong>{department.regularProgramCode}</strong>
                        </span>
                      )}
                      {department.lateralProgramCode && (
                        <span className="px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-800 text-xs font-semibold border border-indigo-200 tabular-nums">
                          Lateral Code ({department.programCodeSourceLabel || "Seat Matrix"}):{" "}
                          <strong>{department.lateralProgramCode}</strong>
                        </span>
                      )}
                      {hasSeatBreakdown && (
                        <span className="px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-800 text-xs font-bold border border-blue-200 tabular-nums">
                          {department.regularIntake} Regular + {department.lateralIntake} Lateral ={" "}
                          {department.totalIntake ??
                            (department.regularIntake || 0) +
                              (department.lateralIntake || 0)}{" "}
                          Seats
                        </span>
                      )}
                    </div>

                    {isUnconfirmedAdmission && department.admissionStatusNote && (
                      <div className="mt-2 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5 max-w-3xl">
                        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{department.admissionStatusNote}</span>
                      </div>
                    )}
                  </div>

                  {/* Live Academic Summary Card */}
                  <div className="lg:col-span-4 bg-slate-50 rounded-3xl p-6 border border-slate-200/80 flex flex-col gap-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Campus Summary
                      </span>
                      <span className="text-xs font-semibold text-blue-700">
                        {instShortName}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-[11px] text-slate-500 block font-medium">
                          Published Alumni
                        </span>
                        <span className="text-2xl font-black text-slate-900 tabular-nums">
                          {publishedAlumniCount}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block font-medium">
                          Listed Faculty
                        </span>
                        <span className="text-2xl font-black text-slate-900 tabular-nums">
                          {facultyList.length}
                        </span>
                      </div>
                      {department.introducedYear != null && (
                        <div>
                          <span className="text-[11px] text-slate-500 block font-medium">
                            Introduced
                          </span>
                          <span className="text-xl font-bold text-slate-900 tabular-nums">
                            {department.introducedYear}
                          </span>
                        </div>
                      )}
                      {hasSeatBreakdown && (
                        <div>
                          <span className="text-[11px] text-slate-500 block font-medium">
                            Published Intake
                          </span>
                          <span className="text-xl font-bold text-slate-900 tabular-nums">
                            {department.totalIntake ??
                              (department.regularIntake || 0) +
                                (department.lateralIntake || 0)}
                          </span>
                        </div>
                      )}
                    </div>

                    {publishedAlumniCount === 0 && unassignedDeptCount > 0 && (
                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 leading-relaxed">
                        {unassignedDeptCount} legacy alumni record
                        {unassignedDeptCount === 1 ? "" : "s"} in this discipline{" "}
                        {unassignedDeptCount === 1 ? "is" : "are"} not yet assigned to a
                        campus and {unassignedDeptCount === 1 ? "is" : "are"} excluded from
                        this campus count.
                      </p>
                    )}

                    <Link
                      href={directoryFilterHref}
                      className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-blue-50 hover:text-blue-700 text-slate-800 text-center text-xs font-semibold transition-colors flex items-center justify-center gap-2 no-underline border border-slate-200"
                    >
                      <Users className="w-4 h-4" />
                      <span>Browse Campus Alumni</span>
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            {/* HEAD OF DEPARTMENT (HOD) — strictly campus-scoped & verified */}
            <section className="w-full py-10 bg-[#EBE7E2]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
                <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs">
                  <div className="flex items-center gap-2 text-blue-600 mb-2">
                    <UserCheck className="w-5 h-5" />
                    <span className="text-xs uppercase font-bold tracking-wider">
                      Head of Department
                    </span>
                  </div>

                  {hasConfirmedHod && department.headOfDepartment ? (
                    <div className="max-w-md mt-4">
                      {(() => {
                        const hod = department.headOfDepartment;
                        const hodMetas: FacultyProfileMeta[] = [];
                        if (hod.qualification) {
                          hodMetas.push({
                            icon: "qualification",
                            label: hod.qualification,
                          });
                        }
                        hodMetas.push({
                          icon: "department",
                          label: hod.experience || department.name,
                        });
                        const extraParts = [
                          `${hod.designation || "Head of Department"} · ${department.name}`,
                          instShortName,
                          hod.qualification,
                          hod.specialization,
                        ].filter(Boolean);

                        return (
                          <FacultyProfileCard
                            variant="principal"
                            name={hod.name || "Head of Department"}
                            roleLabel={hod.designation || "Head of Department"}
                            isHighlightedRole
                            bio={
                              hod.bio ||
                              (hod.specialization
                                ? `Specializing in ${hod.specialization} at ${instShortName}.`
                                : `Leading ${department.name} at ${instShortName}.`)
                            }
                            photoUrl={formatSafeUrl(hod.photo)}
                            initials={getInitials(hod.name)}
                            campusTag={instShortName}
                            metas={hodMetas}
                            extraDetails={
                              extraParts.length > 0
                                ? extraParts.join(" — ")
                                : undefined
                            }
                          />
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="mt-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
                      HOD: Not confirmed in the current published department listing for{" "}
                      <strong>{instShortName}</strong>.
                    </div>
                  )}
                </div>

                {/* VERIFIED DEPARTMENT FACULTY LISTING */}
                <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-blue-600 mb-1">
                        <Award className="w-5 h-5" />
                        <span className="text-xs uppercase font-bold tracking-wider">
                          Published Faculty Listing
                        </span>
                      </div>
                      <h2 className="text-2xl font-extrabold text-slate-900">
                        Department Faculty Directory
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Published department listing for {instShortName}. Rosters are not
                        guaranteed exhaustive or permanent.
                      </p>
                    </div>
                    {department.verification?.verifiedAt && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Verified: {department.verification.verifiedAt}
                      </span>
                    )}
                  </div>

                  {facultyList.length === 0 ? (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-sm text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <span>
                        No department-specific faculty listing is currently published for{" "}
                        {department.name} at {instShortName}.
                      </span>
                      <a
                        href={`mailto:${instEmail}`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold no-underline shrink-0"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{instEmail}</span>
                      </a>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {facultyList.map((member, idx) => {
                        const memberMetas: FacultyProfileMeta[] = [];
                        if (member.qualification) {
                          memberMetas.push({
                            icon: "qualification",
                            label: member.qualification,
                          });
                        }
                        memberMetas.push({
                          icon: member.isHod ? "award" : "department",
                          label: member.isHod
                            ? "HOD"
                            : department.shortName || "BTEUP",
                        });
                        const extraParts = [
                          `${member.designation || "Faculty"} · ${department.name} (${instShortName})`,
                          member.qualification,
                          member.specialization,
                        ].filter(Boolean);

                        return (
                          <FacultyProfileCard
                            key={member._id || `${member.name}-${idx}`}
                            variant="faculty"
                            name={member.name}
                            roleLabel={member.designation || "Faculty"}
                            isHighlightedRole={Boolean(member.isHod)}
                            bio={
                              member.specialization ||
                              `${member.designation || "Faculty"} in ${department.name} at ${instShortName}.`
                            }
                            initials={getInitials(member.name)}
                            campusTag={instShortName}
                            metas={memberMetas}
                            extraDetails={extraParts.join(" — ")}
                            index={idx}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* VERIFIED LABORATORIES (shown only when real verified data exists) */}
                {laboratories.length > 0 && (
                  <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5">
                    <h2 className="text-2xl font-extrabold text-slate-900">
                      Laboratories
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {laboratories.map((lab, idx) => (
                        <div
                          key={lab._id || `${lab.name}-${idx}`}
                          className="rounded-2xl bg-slate-50 border border-slate-200 p-5"
                        >
                          <h3 className="text-base font-bold text-slate-900">{lab.name}</h3>
                          {lab.description && (
                            <p className="text-sm text-slate-600 mt-1">{lab.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* VERIFICATION NOTES & SOURCE LINKS */}
                {department.verification &&
                  ((department.verification.notes &&
                    department.verification.notes.length > 0) ||
                    (department.verification.sourceUrls &&
                      department.verification.sourceUrls.length > 0)) && (
                    <div className="rounded-2xl bg-slate-100/80 border border-slate-200 p-5 space-y-3">
                      {department.verification.notes &&
                        department.verification.notes.length > 0 && (
                          <ul className="text-xs text-slate-700 list-disc pl-5 space-y-1">
                            {department.verification.notes.map((n, i) => (
                              <li key={i}>{n}</li>
                            ))}
                          </ul>
                        )}
                      {department.verification.sourceUrls &&
                        department.verification.sourceUrls.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {department.verification.sourceUrls.map((url) => {
                              const safe = formatSafeUrl(url);
                              if (!safe) return null;
                              const label = safe
                                .replace(/^https?:\/\/(www\.)?/, "")
                                .slice(0, 48);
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
                    </div>
                  )}
              </div>
            </section>

            {/* ALUMNI CONNECTION BANNER */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
              <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-purple-800 p-8 sm:p-10 text-white shadow-lg">
                <div className="max-w-3xl">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
                    <GraduationCap className="w-4 h-4" />
                    <span>{instShortName}</span>
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-3">
                    Browse {department.name} Alumni
                  </h2>
                  <p className="text-sm sm:text-base text-blue-100 max-w-2xl mb-6 leading-relaxed">
                    View published alumni records linked to {department.name} at{" "}
                    {instName}, or register your profile for review.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={directoryFilterHref}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-blue-700 font-bold hover:bg-blue-50 transition-colors no-underline text-sm"
                    >
                      <span>Browse {department.name} Alumni</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href={registerWithInstHref}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/15 text-white font-bold hover:bg-white/25 transition-colors no-underline text-sm"
                    >
                      <span>Join as an Alumnus</span>
                      <Users className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
