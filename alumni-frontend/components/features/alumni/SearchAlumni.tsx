"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Users,
  Loader2,
  X,
} from "lucide-react";
import { ApiError, alumniApi } from "@/lib/api";
import { t } from "@/lib/i18n";
import AlumniCard from "@/components/common/AlumniCard";
import AntigravityHeroField from "@/components/features/alumni/AntigravityHeroField";
import { useDirectoryParams } from "@/hooks/useDirectoryParams";
import type { Alumni, DirectoryFilters } from "@/types";

interface Pagination {
  total: number;
  page: number;
  pages: number;
  limit: number;
}

const ITEMS_PER_PAGE = 12;

const DIRECTORY_UNAVAILABLE_MESSAGE =
  "Alumni directory is temporarily unavailable. Please try again.";

const SECTOR_LABELS: Record<string, string> = {
  GOVERNMENT: "Government",
  PSU: "PSU",
  PRIVATE: "Private",
  BUSINESS: "Business",
  SELF_EMPLOYED: "Self Employed",
  HIGHER_EDUCATION: "Higher Education",
  JOB_SEEKING: "Job Seeking",
  RETIRED: "Retired",
  OTHER: "Other",
};

export default function SearchAlumni() {
  const { params, updateParams, clearAll } = useDirectoryParams();

  const [inputQuery, setInputQuery] = useState(params.q);
  const [alumni, setAlumni] = useState<Alumni[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: params.page,
    pages: 0,
    limit: ITEMS_PER_PAGE,
  });
  const [filterOptions, setFilterOptions] = useState<DirectoryFilters>({
    institutions: [],
    departments: [],
    graduationYears: [],
    companies: [],
    cities: [],
    employmentSectors: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const requestIdRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setInputQuery(params.q);
  }, [params.q]);

  useEffect(() => {
    const trimmed = inputQuery.trim();
    if (trimmed === params.q) return;

    const timer = setTimeout(() => {
      updateParams({ q: trimmed }, { historyMode: "replace", resetPage: true });
    }, 300);

    return () => clearTimeout(timer);
  }, [inputQuery, params.q, updateParams]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        e.key === "/" &&
        tag !== "INPUT" &&
        tag !== "TEXTAREA" &&
        tag !== "SELECT" &&
        !target?.isContentEditable
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape" && mobileFiltersOpen) {
        setMobileFiltersOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileFiltersOpen]);

  const executeSearch = useCallback(
    async (signal?: AbortSignal) => {
      const reqId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const sortParts = params.sortBy ? params.sortBy.split(":") : [];
        const sortBy = sortParts[0] || undefined;
        const sortOrder = sortParts[1] || undefined;

        const response = await alumniApi.getAlumni(
          {
            q: params.q || undefined,
            institution: params.institution || undefined,
            department: params.department || undefined,
            batch: params.batch || undefined,
            employmentSector: params.employmentSector || undefined,
            city: params.city || undefined,
            company: params.company || undefined,
            availableForMentorship: params.availableForMentorship
              ? "true"
              : undefined,
            availableForReferrals: params.availableForReferrals
              ? "true"
              : undefined,
            sortBy,
            sortOrder,
            page: params.page,
            limit: ITEMS_PER_PAGE,
          },
          { signal },
        );

        if (reqId !== requestIdRef.current) return;

        setAlumni(response.data || []);
        setPagination(
          response.pagination || {
            total: 0,
            page: params.page,
            pages: 0,
            limit: ITEMS_PER_PAGE,
          },
        );
        if (response.filters) {
          setFilterOptions(response.filters);
        }
        setHasLoadedOnce(true);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        if (reqId !== requestIdRef.current) return;

        if (err instanceof ApiError && err.status === 400) {
          setError(err.message);
        } else {
          setError(DIRECTORY_UNAVAILABLE_MESSAGE);
        }
        setAlumni([]);
      } finally {
        if (reqId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    [
      params.q,
      params.institution,
      params.department,
      params.batch,
      params.employmentSector,
      params.city,
      params.company,
      params.availableForMentorship,
      params.availableForReferrals,
      params.sortBy,
      params.page,
    ],
  );

  useEffect(() => {
    const controller = new AbortController();
    void executeSearch(controller.signal);
    return () => controller.abort();
  }, [executeSearch]);

  const handleInstitutionChange = (nextInst: string) => {
    updateParams(
      { institution: nextInst, department: "" },
      { historyMode: "replace", resetPage: true },
    );
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage }, { historyMode: "push", resetPage: false });
  };

  const handleClearAll = () => {
    setInputQuery("");
    clearAll();
  };

  const matchedDepartmentOption = filterOptions.departments.find(
    (d) =>
      d.slug.toLowerCase() === params.department.toLowerCase() ||
      d.name.toLowerCase() === params.department.toLowerCase(),
  );
  const resolvedDepartmentSelectValue = matchedDepartmentOption
    ? matchedDepartmentOption.slug
    : params.department;

  const matchedInstitutionOption = filterOptions.institutions.find(
    (i) =>
      i.slug.toLowerCase() === params.institution.toLowerCase() ||
      i._id === params.institution,
  );
  const resolvedInstitutionSelectValue = matchedInstitutionOption
    ? matchedInstitutionOption.slug
    : params.institution;

  const sidebarFilterCount = [
    params.institution,
    params.department,
    params.batch,
    params.employmentSector,
    params.city,
    params.company,
  ].filter(Boolean).length;

  const hasActiveFilters = Boolean(
    params.q || sidebarFilterCount > 0 || params.sortBy || inputQuery.trim(),
  );

  const hasFilterChips = Boolean(
    params.q ||
      params.institution ||
      params.department ||
      params.batch ||
      params.employmentSector ||
      params.city ||
      params.company
  );

  const batchesCount = filterOptions.graduationYears.length;
  const companiesCount = filterOptions.companies?.length || 0;
  const thirdMetricValue =
    companiesCount > 0 ? companiesCount : filterOptions.departments.length;
  const thirdMetricLabel = companiesCount > 0 ? "Companies" : "Departments";

  const renderFilterControls = (idPrefix: string, isMobileDrawer: boolean) => (
    <div className="space-y-4">
      {/* Institution */}
      <div>
        <label
          htmlFor={`${idPrefix}-institution`}
          className="block text-xs font-medium text-zinc-600 mb-1.5"
        >
          Institution
        </label>
        <select
          id={`${idPrefix}-institution`}
          aria-label="Filter by institution"
          value={resolvedInstitutionSelectValue}
          onChange={(e) => handleInstitutionChange(e.target.value)}
          className={`clean-select w-full ${
            isMobileDrawer ? "h-10 text-sm" : "h-9 text-xs"
          } px-3 rounded-lg bg-zinc-50/70 border border-zinc-200 text-zinc-900 focus:outline-none focus:bg-white focus:border-zinc-900 transition-colors cursor-pointer`}
        >
          <option value="">All Institutions</option>
          {params.institution && !matchedInstitutionOption && (
            <option value={params.institution}>{params.institution}</option>
          )}
          {filterOptions.institutions.map((inst) => (
            <option key={inst.slug} value={inst.slug}>
              {inst.shortName || inst.name}
            </option>
          ))}
        </select>
      </div>

      {/* Department */}
      <div>
        <label
          htmlFor={`${idPrefix}-department`}
          className="block text-xs font-medium text-zinc-600 mb-1.5"
        >
          Department
        </label>
        <select
          id={`${idPrefix}-department`}
          aria-label="Filter by department"
          value={resolvedDepartmentSelectValue}
          onChange={(e) =>
            updateParams({ department: e.target.value }, { resetPage: true })
          }
          className={`clean-select w-full ${
            isMobileDrawer ? "h-10 text-sm" : "h-9 text-xs"
          } px-3 rounded-lg bg-zinc-50/70 border border-zinc-200 text-zinc-900 focus:outline-none focus:bg-white focus:border-zinc-900 transition-colors cursor-pointer`}
        >
          <option value="">All Departments</option>
          {params.department && !matchedDepartmentOption && (
            <option value={params.department}>{params.department}</option>
          )}
          {filterOptions.departments.map((dept) => (
            <option key={dept.slug} value={dept.slug}>
              {dept.name}
            </option>
          ))}
        </select>
      </div>

      {/* Batch */}
      <div>
        <label
          htmlFor={`${idPrefix}-batch`}
          className="block text-xs font-medium text-zinc-600 mb-1.5"
        >
          Batch
        </label>
        <select
          id={`${idPrefix}-batch`}
          aria-label="Filter by batch"
          value={params.batch}
          onChange={(e) =>
            updateParams({ batch: e.target.value }, { resetPage: true })
          }
          className={`clean-select w-full ${
            isMobileDrawer ? "h-10 text-sm" : "h-9 text-xs"
          } px-3 rounded-lg bg-zinc-50/70 border border-zinc-200 text-zinc-900 focus:outline-none focus:bg-white focus:border-zinc-900 transition-colors cursor-pointer`}
        >
          <option value="">All Batches</option>
          {params.batch &&
            !filterOptions.graduationYears.includes(params.batch) && (
              <option value={params.batch}>{params.batch}</option>
            )}
          {filterOptions.graduationYears.map((batch) => (
            <option key={batch} value={batch}>
              {batch}
            </option>
          ))}
        </select>
      </div>

      {/* Sector */}
      <div>
        <label
          htmlFor={`${idPrefix}-sector`}
          className="block text-xs font-medium text-zinc-600 mb-1.5"
        >
          Sector
        </label>
        <select
          id={`${idPrefix}-sector`}
          aria-label="Filter by employment sector"
          value={params.employmentSector}
          onChange={(e) =>
            updateParams(
              { employmentSector: e.target.value },
              { resetPage: true },
            )
          }
          className={`clean-select w-full ${
            isMobileDrawer ? "h-10 text-sm" : "h-9 text-xs"
          } px-3 rounded-lg bg-zinc-50/70 border border-zinc-200 text-zinc-900 focus:outline-none focus:bg-white focus:border-zinc-900 transition-colors cursor-pointer`}
        >
          <option value="">All Sectors</option>
          {Object.entries(SECTOR_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* City */}
      {filterOptions.cities?.length || params.city ? (
        <div>
          <label
            htmlFor={`${idPrefix}-city`}
            className="block text-xs font-medium text-zinc-600 mb-1.5"
          >
            City
          </label>
          <select
            id={`${idPrefix}-city`}
            aria-label="Filter by city"
            value={params.city}
            onChange={(e) =>
              updateParams({ city: e.target.value }, { resetPage: true })
            }
            className={`clean-select w-full ${
              isMobileDrawer ? "h-10 text-sm" : "h-9 text-xs"
            } px-3 rounded-lg bg-zinc-50/70 border border-zinc-200 text-zinc-900 focus:outline-none focus:bg-white focus:border-zinc-900 transition-colors cursor-pointer`}
          >
            <option value="">All Cities</option>
            {params.city &&
              !(filterOptions.cities || []).includes(params.city) && (
                <option value={params.city}>{params.city}</option>
              )}
            {(filterOptions.cities || []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {/* Company */}
      {filterOptions.companies?.length || params.company ? (
        <div>
          <label
            htmlFor={`${idPrefix}-company`}
            className="block text-xs font-medium text-zinc-600 mb-1.5"
          >
            Company
          </label>
          <select
            id={`${idPrefix}-company`}
            aria-label="Filter by company"
            value={params.company}
            onChange={(e) =>
              updateParams({ company: e.target.value }, { resetPage: true })
            }
            className={`clean-select w-full ${
              isMobileDrawer ? "h-10 text-sm" : "h-9 text-xs"
            } px-3 rounded-lg bg-zinc-50/70 border border-zinc-200 text-zinc-900 focus:outline-none focus:bg-white focus:border-zinc-900 transition-colors cursor-pointer`}
          >
            <option value="">All Companies</option>
            {params.company &&
              !(filterOptions.companies || []).includes(params.company) && (
                <option value={params.company}>{params.company}</option>
              )}
            {(filterOptions.companies || []).slice(0, 60).map((comp) => (
              <option key={comp} value={comp}>
                {comp}
              </option>
            ))}
          </select>
        </div>
      ) : null}

    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950 flex flex-col">
      {/* Hero Section with Interactive 3D Antigravity Dot Field */}
      <section className="relative bg-white border-b border-zinc-200/90 overflow-hidden">
        <AntigravityHeroField motionEnabled={motionEnabled} />

        {/* Soft radial vignette so text stays crisp over moving dots */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 70% 80% at 24% 48%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.55) 55%, rgba(255,255,255,0.12) 100%)",
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 sm:pt-12 sm:pb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/90 border border-zinc-200/90 shadow-2xs mb-4">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-medium text-zinc-700">
                  {hasLoadedOnce && !error
                    ? `${pagination.total} Verified Alumni${
                        batchesCount > 0 ? ` · ${batchesCount} Batches` : ""
                      }`
                    : "Verified Alumni Directory"}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950">
                {t("search.title")}
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-zinc-600 leading-relaxed max-w-xl">
                {t("search.subtitle")} Move your cursor across the header or
                hover over any profile card to interact with the 3D dot field.
              </p>
            </div>

            {/* Compact Metrics + 3D Field Control */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              <div className="flex items-center gap-5 px-4 py-2.5 rounded-xl bg-white/90 backdrop-blur-sm border border-zinc-200/90">
                <div>
                  <div className="font-mono text-lg font-semibold text-zinc-950 leading-none">
                    {hasLoadedOnce && !error ? pagination.total : "—"}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-1">
                    Total Alumni
                  </div>
                </div>
                <div className="w-px h-7 bg-zinc-200" />
                <div>
                  <div className="font-mono text-lg font-semibold text-zinc-950 leading-none">
                    {batchesCount > 0 ? batchesCount : "—"}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-1">Batches</div>
                </div>
                <div className="w-px h-7 bg-zinc-200" />
                <div>
                  <div className="font-mono text-lg font-semibold text-zinc-950 leading-none">
                    {thirdMetricValue > 0 ? thirdMetricValue : "—"}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-1">
                    {thirdMetricLabel}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMotionEnabled((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/90 backdrop-blur-sm border border-zinc-200/90 hover:border-zinc-300 text-xs font-medium text-zinc-700 transition-colors cursor-pointer"
                title="Toggle 3D Antigravity dot physics"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    motionEnabled ? "bg-blue-600" : "bg-zinc-400"
                  }`}
                />
                <span>{motionEnabled ? "3D Dots: On" : "3D Dots: Off"}</span>
              </button>
            </div>
          </div>

          {/* Unified Command Search Bar */}
          <div className="mt-7 flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                aria-label="Search alumni"
                placeholder="Search by name, role, company, department, or city..."
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                className="w-full h-11 pl-10 pr-20 rounded-xl bg-white border border-zinc-300/90 text-sm text-zinc-950 placeholder:text-zinc-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-zinc-950/10 focus:border-zinc-900 transition-all"
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {isLoading && (
                  <Loader2
                    className="w-4 h-4 text-blue-600 animate-spin"
                    aria-hidden="true"
                  />
                )}
                {inputQuery.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear search input"
                    onClick={() => {
                      setInputQuery("");
                      updateParams({ q: "" }, { resetPage: true });
                      searchInputRef.current?.focus();
                    }}
                    className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-zinc-400 bg-zinc-50 border border-zinc-200 rounded">
                  /
                </kbd>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Directory Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        <div className="flex flex-col lg:flex-row gap-7 items-start">
          {/* Desktop Sticky Filter Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0 sticky top-22 bg-white rounded-2xl border border-zinc-200/90 p-5">
            <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-zinc-700" />
                <h2 className="text-sm font-semibold text-zinc-950">Filters</h2>
                {sidebarFilterCount > 0 && (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-full bg-zinc-950 text-white leading-none">
                    {sidebarFilterCount}
                  </span>
                )}
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-950 transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>

            {renderFilterControls("desktop", false)}
          </aside>

          {/* Main Results Column */}
          <section className="flex-1 min-w-0 w-full">
            {/* Results Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filters</span>
                  {sidebarFilterCount > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-950 text-white">
                      {sidebarFilterCount}
                    </span>
                  )}
                </button>

                {!isLoading && !error && hasLoadedOnce && (
                  <p className="text-sm text-zinc-600">
                    Showing{" "}
                    <span className="font-semibold text-zinc-950">
                      {alumni.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-zinc-950">
                      {pagination.total}
                    </span>{" "}
                    alumni
                  </p>
                )}
                {isLoading && (
                  <p className="text-sm text-zinc-500">Loading...</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="sort-select"
                    className="text-xs text-zinc-500 hidden sm:inline"
                  >
                    Sort:
                  </label>
                  <select
                    id="sort-select"
                    aria-label="Sort alumni"
                    value={params.sortBy}
                    onChange={(e) =>
                      updateParams(
                        { sortBy: e.target.value },
                        { resetPage: true },
                      )
                    }
                    className="clean-select h-8 px-2.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-800 focus:outline-none focus:border-zinc-900 cursor-pointer"
                  >
                    <option value="">Default</option>
                    <option value="name:asc">Name (A–Z)</option>
                    <option value="passoutYear:desc">Batch (Newest)</option>
                    <option value="passoutYear:asc">Batch (Oldest)</option>
                    <option value="createdAt:desc">Recently Added</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Active Filter Pills Row */}
            {hasFilterChips && (
              <div className="flex flex-wrap items-center gap-2 mb-4">
                {params.q && (
                  <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white border border-zinc-200 text-xs font-medium text-zinc-700 shadow-2xs">
                    <span>Search: &ldquo;{params.q}&rdquo;</span>
                    <button
                      type="button"
                      aria-label="Remove search filter"
                      onClick={() => {
                        setInputQuery("");
                        updateParams({ q: "" }, { resetPage: true });
                      }}
                      className="p-0.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {params.institution && (
                  <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white border border-zinc-200 text-xs font-medium text-zinc-700 shadow-2xs">
                    <span>
                      {matchedInstitutionOption?.shortName ||
                        params.institution}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove institution filter"
                      onClick={() =>
                        updateParams({ institution: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {params.department && (
                  <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white border border-zinc-200 text-xs font-medium text-zinc-700 shadow-2xs">
                    <span>
                      {matchedDepartmentOption?.name || params.department}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove department filter"
                      onClick={() =>
                        updateParams({ department: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {params.batch && (
                  <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white border border-zinc-200 text-xs font-medium text-zinc-700 shadow-2xs">
                    <span>Batch {params.batch}</span>
                    <button
                      type="button"
                      aria-label="Remove batch filter"
                      onClick={() =>
                        updateParams({ batch: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {params.employmentSector && (
                  <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white border border-zinc-200 text-xs font-medium text-zinc-700 shadow-2xs">
                    <span>
                      {SECTOR_LABELS[params.employmentSector] ||
                        params.employmentSector}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove sector filter"
                      onClick={() =>
                        updateParams(
                          { employmentSector: "" },
                          { resetPage: true },
                        )
                      }
                      className="p-0.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {params.city && (
                  <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white border border-zinc-200 text-xs font-medium text-zinc-700 shadow-2xs">
                    <span>City: {params.city}</span>
                    <button
                      type="button"
                      aria-label="Remove city filter"
                      onClick={() =>
                        updateParams({ city: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                {params.company && (
                  <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-white border border-zinc-200 text-xs font-medium text-zinc-700 shadow-2xs">
                    <span>Company: {params.company}</span>
                    <button
                      type="button"
                      aria-label="Remove company filter"
                      onClick={() =>
                        updateParams({ company: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-950 ml-1 underline underline-offset-2 cursor-pointer"
                >
                  Reset all
                </button>
              </div>
            )}

            {/* Outage / Error State */}
            {!isLoading && error && (
              <div
                role="alert"
                className="bg-red-50/90 border border-red-200 rounded-2xl p-8 text-center mb-6"
              >
                <p className="text-sm font-medium text-red-700 mb-4">{error}</p>
                <button
                  type="button"
                  onClick={() => void executeSearch()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Loading State */}
            {isLoading && alumni.length === 0 && !error && (
              <div className="bg-white rounded-2xl border border-zinc-200/90 p-14 text-center">
                <Loader2 className="w-8 h-8 text-zinc-700 animate-spin mx-auto" />
                <p className="mt-3 text-sm text-zinc-500">Loading alumni...</p>
              </div>
            )}

            {/* Alumni Grid (keeps existing AlumniCard intact) */}
            {!isLoading && !error && alumni.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {alumni.map((alumniItem, index) => (
                  <AlumniCard
                    key={alumniItem.publicId || alumniItem._id}
                    alumni={alumniItem}
                    index={index}
                    motionEnabled={motionEnabled}
                  />
                ))}
              </div>
            )}

            {/* Empty State */}
            {!isLoading && !error && hasLoadedOnce && alumni.length === 0 && (
              <div className="bg-white rounded-2xl border border-zinc-200/90 p-12 text-center">
                <div className="w-11 h-11 rounded-xl bg-zinc-100 text-zinc-500 flex items-center justify-center mx-auto mb-3">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-950">
                  No alumni found
                </h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                  {hasActiveFilters
                    ? "Try adjusting your search keywords or clearing one or more active filters."
                    : "No approved alumni yet. Check back soon!"}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            )}

            {/* Pagination Bar */}
            {!error && pagination.pages > 1 && (
              <div className="mt-7 pt-5 border-t border-zinc-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-zinc-500">
                  Page{" "}
                  <span className="font-mono font-medium text-zinc-800">
                    {params.page}
                  </span>{" "}
                  of{" "}
                  <span className="font-mono font-medium text-zinc-800">
                    {pagination.pages}
                  </span>{" "}
                  ({pagination.total} total records)
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handlePageChange(Math.max(1, params.page - 1))
                    }
                    disabled={params.page <= 1}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                      params.page <= 1
                        ? "border-zinc-200 bg-white text-zinc-400 cursor-not-allowed"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from(
                      { length: Math.min(pagination.pages, 5) },
                      (_, i) => {
                        let pageNum: number;
                        if (pagination.pages <= 5) {
                          pageNum = i + 1;
                        } else if (params.page <= 3) {
                          pageNum = i + 1;
                        } else if (params.page >= pagination.pages - 2) {
                          pageNum = pagination.pages - 4 + i;
                        } else {
                          pageNum = params.page - 2 + i;
                        }
                        const active = params.page === pageNum;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => handlePageChange(pageNum)}
                            className={`w-8 h-8 rounded-lg text-xs font-mono font-medium cursor-pointer ${
                              active
                                ? "bg-zinc-950 text-white"
                                : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      },
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handlePageChange(
                        Math.min(pagination.pages, params.page + 1),
                      )
                    }
                    disabled={params.page >= pagination.pages}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                      params.page >= pagination.pages
                        ? "border-zinc-200 bg-white text-zinc-400 cursor-not-allowed"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    }`}
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Mobile Filter Drawer (mounted only when open to avoid duplicate controls in DOM) */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileFiltersOpen(false)}
            className="absolute inset-0 bg-zinc-950/35 backdrop-blur-xs"
          />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] bg-white shadow-2xl flex flex-col">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-zinc-800" />
                <h2 className="text-sm font-semibold text-zinc-950">
                  Filter Alumni
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close filters drawer"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {renderFilterControls("mobile", true)}
            </div>
            <div className="p-4 border-t border-zinc-200 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleClearAll();
                  setMobileFiltersOpen(false);
                }}
                className="flex-1 py-2 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 py-2 rounded-lg bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 cursor-pointer"
              >
                Show Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
