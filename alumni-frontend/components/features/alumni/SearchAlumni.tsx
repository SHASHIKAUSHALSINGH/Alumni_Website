"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Users,
  Loader2,
  X,
  UserPlus,
} from "lucide-react";
import { ApiError, alumniApi } from "@/lib/api";
import AlumniCard from "@/components/common/AlumniCard";
import MeadowHero from "@/components/features/alumni/MeadowHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableFilterCombobox } from "@/components/ui/searchable-combobox";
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

const CYCLING_SEARCH_PLACEHOLDERS = [
  'Try searching "Civil Engineering"...',
  'Try searching "Batch of 2020"...',
  'Try searching "Coal India Limited"...',
  'Try searching "Drone Technology"...',
  "Search by name, batch, role, company, or city...",
] as const;

export default function SearchAlumni() {
  const { params, updateParams, clearAll } = useDirectoryParams();

  const [inputQuery, setInputQuery] = useState(params.q);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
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
          { signal }
        );

        if (reqId !== requestIdRef.current) return;

        setAlumni(response.data || []);
        setPagination(
          response.pagination || {
            total: 0,
            page: params.page,
            pages: 0,
            limit: ITEMS_PER_PAGE,
          }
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
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    void executeSearch(controller.signal);
    return () => controller.abort();
  }, [executeSearch]);

  const handleInstitutionChange = (nextInst: string) => {
    updateParams(
      { institution: nextInst, department: "" },
      { historyMode: "replace", resetPage: true }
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
      d.name.toLowerCase() === params.department.toLowerCase()
  );
  const resolvedDepartmentSelectValue = matchedDepartmentOption
    ? matchedDepartmentOption.slug
    : params.department;

  const matchedInstitutionOption = filterOptions.institutions.find(
    (i) =>
      i.slug.toLowerCase() === params.institution.toLowerCase() ||
      i._id === params.institution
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
    params.q || sidebarFilterCount > 0 || params.sortBy || inputQuery.trim()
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

  const registerHref = params.institution
    ? `/register?institution=${encodeURIComponent(params.institution)}`
    : "/register";

  const selectClass = (isMobileDrawer: boolean) =>
    `clean-select w-full ${
      isMobileDrawer ? "h-10 text-sm" : "h-9 text-xs"
    } px-3 rounded-md bg-white border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-700 focus:border-blue-700 transition-colors cursor-pointer`;

  const renderFilterControls = (idPrefix: string, isMobileDrawer: boolean) => (
    <div className="space-y-4">
      {/* Institution */}
      <div>
        <label
          htmlFor={`${idPrefix}-institution`}
          className="block text-xs font-medium text-slate-600 mb-1.5"
        >
          Institution
        </label>
        <select
          id={`${idPrefix}-institution`}
          aria-label="Filter by institution"
          value={resolvedInstitutionSelectValue}
          onChange={(e) => handleInstitutionChange(e.target.value)}
          className={selectClass(isMobileDrawer)}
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
          className="block text-xs font-medium text-slate-600 mb-1.5"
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
          className={selectClass(isMobileDrawer)}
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
          className="block text-xs font-medium text-slate-600 mb-1.5"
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
          className={selectClass(isMobileDrawer)}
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
          className="block text-xs font-medium text-slate-600 mb-1.5"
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
              { resetPage: true }
            )
          }
          className={selectClass(isMobileDrawer)}
        >
          <option value="">All Sectors</option>
          {Object.entries(SECTOR_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Searchable City Combobox */}
      {(filterOptions.cities?.length || params.city) ? (
        <SearchableFilterCombobox
          id={`${idPrefix}-city`}
          label="City"
          ariaLabel="Filter by city"
          allLabel="All Cities"
          searchPlaceholder="Search city..."
          value={params.city}
          options={filterOptions.cities || []}
          onChange={(nextCity) =>
            updateParams({ city: nextCity }, { resetPage: true })
          }
        />
      ) : null}

      {/* Searchable Company Combobox (all normalized employers, no 60-item cap) */}
      {(filterOptions.companies?.length || params.company) ? (
        <SearchableFilterCombobox
          id={`${idPrefix}-company`}
          label="Company"
          ariaLabel="Filter by company"
          allLabel="All Companies"
          searchPlaceholder="Search company..."
          value={params.company}
          options={filterOptions.companies || []}
          onChange={(nextCompany) =>
            updateParams({ company: nextCompany }, { resetPage: true })
          }
        />
      ) : null}
    </div>
  );

  // Cycle search placeholders every 3 seconds when empty & unfocused
  useEffect(() => {
    if (inputQuery.length > 0 || isSearchFocused) return;
    const id = window.setInterval(() => {
      setPlaceholderIndex(
        (prev) => (prev + 1) % CYCLING_SEARCH_PLACEHOLDERS.length
      );
    }, 3000);
    return () => window.clearInterval(id);
  }, [inputQuery, isSearchFocused]);

  return (
    <div className="min-h-screen bg-[#EBE7E2] text-slate-900 flex flex-col">
      {/* Compact Interactive Wildflower Meadow Hero */}
      <MeadowHero />

      {/* Main Directory Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Desktop Sticky Filter Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0 sticky top-24 bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Filters
                </h2>
                {sidebarFilterCount > 0 && (
                  <Badge className="px-1.5 py-0 text-[11px] font-mono bg-slate-900 text-white hover:bg-slate-900">
                    {sidebarFilterCount}
                  </Badge>
                )}
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>

            {renderFilterControls("desktop", false)}
          </aside>

          {/* Results Column */}
          <section className="flex-1 min-w-0 w-full">
            {/* Sticky Unified Search Toolbar (Law of Proximity: lives with Filters, Sort & Results) */}
            <div className="sticky top-20 z-20 bg-[#EBE7E2]/90 backdrop-blur-md py-3 -mx-1 px-1 mb-3">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <Input
                  ref={searchInputRef}
                  type="text"
                  aria-label="Search alumni"
                  placeholder={CYCLING_SEARCH_PLACEHOLDERS[placeholderIndex]}
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  className="w-full h-12 pl-10 pr-20 rounded-xl bg-white border border-neutral-200 text-sm text-slate-950 placeholder:text-neutral-400 shadow-sm focus-visible:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-200"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  {isLoading && (
                    <Loader2
                      className="w-4 h-4 text-blue-700 animate-spin"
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
                      className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <kbd className="hidden sm:inline-flex items-center justify-center w-6 h-6 text-[11px] font-mono text-neutral-500 bg-neutral-100 border border-neutral-200 rounded-md pointer-events-none">
                    /
                  </kbd>
                </div>
              </div>
            </div>

            {/* Single Matching-Results Count & Sort Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden h-8 px-3 text-xs bg-white border-slate-200 text-slate-800 shadow-none"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filters</span>
                  {sidebarFilterCount > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-slate-900 text-white">
                      {sidebarFilterCount}
                    </span>
                  )}
                </Button>

                {!isLoading && !error && hasLoadedOnce && (
                  <p className="text-sm text-slate-600 tabular-nums">
                    Showing{" "}
                    <span className="font-semibold text-slate-950">
                      {alumni.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-slate-950">
                      {pagination.total}
                    </span>{" "}
                    {hasFilterChips ? "matching alumni" : "alumni"}
                  </p>
                )}
                {isLoading && (
                  <p className="text-sm text-slate-500">Loading alumni...</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-select"
                  className="text-xs text-slate-500 hidden sm:inline"
                >
                  Sort:
                </label>
                <select
                  id="sort-select"
                  aria-label="Sort alumni"
                  value={params.sortBy}
                  onChange={(e) =>
                    updateParams({ sortBy: e.target.value }, { resetPage: true })
                  }
                  className="clean-select h-8 px-2.5 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-700 cursor-pointer"
                >
                  <option value="">Default</option>
                  <option value="name:asc">Name (A–Z)</option>
                  <option value="passoutYear:desc">Batch (Newest)</option>
                  <option value="passoutYear:asc">Batch (Oldest)</option>
                  <option value="createdAt:desc">Recently Added</option>
                </select>
              </div>
            </div>

            {/* Active Filter Chips */}
            {hasFilterChips && (
              <div className="flex flex-wrap items-center gap-2 mb-4">
                {params.q && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 pl-2.5 pr-1.5 py-1 bg-white border border-slate-200 text-slate-700 font-medium hover:bg-white"
                  >
                    <span>Search: &ldquo;{params.q}&rdquo;</span>
                    <button
                      type="button"
                      aria-label="Remove search filter"
                      onClick={() => {
                        setInputQuery("");
                        updateParams({ q: "" }, { resetPage: true });
                      }}
                      className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}

                {params.institution && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 pl-2.5 pr-1.5 py-1 bg-white border border-slate-200 text-slate-700 font-medium hover:bg-white"
                  >
                    <span>
                      {matchedInstitutionOption?.shortName || params.institution}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove institution filter"
                      onClick={() =>
                        updateParams({ institution: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}

                {params.department && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 pl-2.5 pr-1.5 py-1 bg-white border border-slate-200 text-slate-700 font-medium hover:bg-white"
                  >
                    <span>
                      {matchedDepartmentOption?.name || params.department}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove department filter"
                      onClick={() =>
                        updateParams({ department: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}

                {params.batch && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 pl-2.5 pr-1.5 py-1 bg-white border border-slate-200 text-slate-700 font-medium hover:bg-white"
                  >
                    <span>Batch {params.batch}</span>
                    <button
                      type="button"
                      aria-label="Remove batch filter"
                      onClick={() =>
                        updateParams({ batch: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}

                {params.employmentSector && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 pl-2.5 pr-1.5 py-1 bg-white border border-slate-200 text-slate-700 font-medium hover:bg-white"
                  >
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
                          { resetPage: true }
                        )
                      }
                      className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}

                {params.city && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 pl-2.5 pr-1.5 py-1 bg-white border border-slate-200 text-slate-700 font-medium hover:bg-white"
                  >
                    <span>City: {params.city}</span>
                    <button
                      type="button"
                      aria-label="Remove city filter"
                      onClick={() =>
                        updateParams({ city: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}

                {params.company && (
                  <Badge
                    variant="secondary"
                    className="gap-1.5 pl-2.5 pr-1.5 py-1 bg-white border border-slate-200 text-slate-700 font-medium hover:bg-white"
                  >
                    <span>Company: {params.company}</span>
                    <button
                      type="button"
                      aria-label="Remove company filter"
                      onClick={() =>
                        updateParams({ company: "" }, { resetPage: true })
                      }
                      className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                )}

                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium text-blue-700 hover:underline ml-1 cursor-pointer"
                >
                  Reset all
                </button>
              </div>
            )}

            {/* Error / Outage State */}
            {!isLoading && error && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl p-8 text-center mb-6"
              >
                <p className="text-sm font-medium text-red-700 mb-4">{error}</p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void executeSearch()}
                  className="bg-slate-900 hover:bg-slate-800 text-white"
                >
                  Retry
                </Button>
              </div>
            )}

            {/* Layout-Stable Skeleton Grid (matches AlumniCard geometry) */}
            {isLoading && alumni.length === 0 && !error && (
              <div
                role="status"
                aria-label="Loading alumni"
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
              >
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-3xl border border-slate-200/80 bg-white overflow-hidden flex flex-col animate-pulse"
                  >
                    <div className="pt-8 pb-2 px-6 flex justify-center">
                      <div className="w-32 h-32 rounded-full bg-slate-200" />
                    </div>
                    <div className="p-6 pt-3 flex-1 flex flex-col items-center">
                      <div className="flex items-center justify-center gap-2 mb-3">
                        <div className="h-5 w-24 rounded-full bg-slate-200" />
                        <div className="h-5 w-28 rounded-full bg-slate-100" />
                      </div>
                      <div className="h-6 w-40 rounded-md bg-slate-200 mb-2" />
                      <div className="h-4 w-32 rounded bg-slate-100 mb-1.5" />
                      <div className="h-4 w-28 rounded bg-slate-100" />
                      <div className="mt-6 pt-5 border-t border-slate-100 w-full">
                        <div className="h-10 w-full rounded-xl bg-slate-100" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Alumni Cards Grid */}
            {!isLoading && !error && alumni.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {alumni.map((alumniItem, index) => (
                  <AlumniCard
                    key={alumniItem.publicId || alumniItem._id}
                    alumni={alumniItem}
                    index={index}
                  />
                ))}
              </div>
            )}

            {/* Contextual Empty State with Registration CTA */}
            {!isLoading && !error && hasLoadedOnce && alumni.length === 0 && (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                <div className="w-11 h-11 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-3">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-950">
                  No alumni found
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto leading-relaxed">
                  {params.institution && !params.q
                    ? `No published alumni profiles are linked to ${
                        matchedInstitutionOption?.name || params.institution
                      } for the selected filters yet. If you graduated from this campus, register your profile to get listed.`
                    : hasActiveFilters
                      ? "No published profiles match your current search or filter selection. Try adjusting your filters, or register if you aren't listed yet."
                      : "No published alumni profiles are available yet. Be among the first to join the directory."}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {hasActiveFilters && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleClearAll}
                      className="border-slate-300 text-slate-800 shadow-none"
                    >
                      Reset all filters
                    </Button>
                  )}
                  <Button
                    asChild
                    size="sm"
                    className="bg-slate-900 hover:bg-slate-800 text-white"
                  >
                    <Link href={registerHref} className="no-underline">
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Join Network</span>
                    </Link>
                  </Button>
                </div>
              </div>
            )}

            {/* Pagination Bar */}
            {!error && pagination.pages > 1 && (
              <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-slate-500 tabular-nums">
                  Page{" "}
                  <span className="font-mono font-medium text-slate-800">
                    {params.page}
                  </span>{" "}
                  of{" "}
                  <span className="font-mono font-medium text-slate-800">
                    {pagination.pages}
                  </span>{" "}
                  ({pagination.total} matching records)
                </p>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handlePageChange(Math.max(1, params.page - 1))
                    }
                    disabled={params.page <= 1}
                    className="h-8 px-3 text-xs border-slate-200 shadow-none"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </Button>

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
                            className={`w-8 h-8 rounded-md text-xs font-mono font-medium cursor-pointer transition-colors ${
                              active
                                ? "bg-slate-900 text-white"
                                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      }
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handlePageChange(
                        Math.min(pagination.pages, params.page + 1)
                      )
                    }
                    disabled={params.page >= pagination.pages}
                    className="h-8 px-3 text-xs border-slate-200 shadow-none"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Accessible Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter alumni"
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-slate-950/45 backdrop-blur-[1px]"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs bg-white h-full shadow-2xl flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-slate-700" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Filters
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {renderFilterControls("mobile", true)}
            </div>

            <div className="p-4 border-t border-slate-200 flex items-center gap-2">
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleClearAll();
                    setMobileFiltersOpen(false);
                  }}
                  className="flex-1 border-slate-200 shadow-none"
                >
                  Clear all
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 bg-slate-900 hover:bg-slate-800 text-white"
              >
                Show results
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
