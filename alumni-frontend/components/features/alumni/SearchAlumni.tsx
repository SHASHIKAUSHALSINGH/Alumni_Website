"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Filter,
  GraduationCap,
  Loader2,
  X,
} from 'lucide-react';
import { ApiError, alumniApi } from '@/lib/api';
import { t } from '@/lib/i18n';
import AlumniCard from '@/components/common/AlumniCard';
import { useDirectoryParams } from '@/hooks/useDirectoryParams';
import type { Alumni, DirectoryFilters } from '@/types';

const DIRECTORY_UNAVAILABLE_MESSAGE =
  'Alumni directory is temporarily unavailable. Please try again.';

interface Pagination {
  total: number;
  page: number;
  pages: number;
  limit: number;
}

const ITEMS_PER_PAGE = 12;

const SECTOR_LABELS: Record<string, string> = {
  GOVERNMENT: 'Government',
  PSU: 'PSU',
  PRIVATE: 'Private',
  BUSINESS: 'Business',
  SELF_EMPLOYED: 'Self Employed',
  HIGHER_EDUCATION: 'Higher Education',
  JOB_SEEKING: 'Job Seeking',
  RETIRED: 'Retired',
  OTHER: 'Other',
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

  const requestIdRef = useRef(0);

  useEffect(() => {
    setInputQuery(params.q);
  }, [params.q]);

  useEffect(() => {
    const trimmed = inputQuery.trim();
    if (trimmed === params.q) return;

    const timer = setTimeout(() => {
      updateParams({ q: trimmed }, { historyMode: 'replace', resetPage: true });
    }, 300);

    return () => clearTimeout(timer);
  }, [inputQuery, params.q, updateParams]);

  const executeSearch = useCallback(
    async (signal?: AbortSignal) => {
      const reqId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const sortParts = params.sortBy ? params.sortBy.split(':') : [];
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
            availableForMentorship: params.availableForMentorship ? 'true' : undefined,
            availableForReferrals: params.availableForReferrals ? 'true' : undefined,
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
        if ((err as Error)?.name === 'AbortError') return;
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
      { institution: nextInst, department: '' },
      { historyMode: 'replace', resetPage: true }
    );
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ page: nextPage }, { historyMode: 'push', resetPage: false });
  };

  const handleClearAll = () => {
    setInputQuery('');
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

  const hasActiveFilters = Boolean(
    params.q ||
      params.institution ||
      params.department ||
      params.batch ||
      params.employmentSector ||
      params.city ||
      params.company ||
      params.availableForMentorship ||
      params.availableForReferrals ||
      params.sortBy ||
      inputQuery.trim()
  );

  const selectStyle: React.CSSProperties = {
    padding: '0.625rem 1rem',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    borderRadius: '0.5rem',
    fontSize: '0.875rem',
    color: '#374151',
    cursor: 'pointer',
    outline: 'none',
  };

  const chipStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
    padding: '0.25rem 0.625rem',
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
    border: '1px solid #bfdbfe',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    fontWeight: 500,
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
        padding: '4rem 1rem',
        textAlign: 'center'
      }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'white', marginBottom: '0.5rem' }}>
          {t('search.title')}
        </h1>
        <p style={{ fontSize: '1.125rem', color: 'rgba(255,255,255,0.9)' }}>
          {t('search.subtitle')}
        </p>
      </div>

      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '2rem 1rem' }}>
        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            backgroundColor: 'white',
            borderRadius: '1rem',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            padding: '1.5rem',
            marginBottom: '2rem',
            border: '1px solid #e5e7eb'
          }}
        >
          {/* Search Input and Clear Filters */}
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search style={{
                position: 'absolute',
                left: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#9ca3af',
                width: '1.25rem',
                height: '1.25rem'
              }} />
              <input
                type="text"
                aria-label="Search alumni"
                placeholder={t('search.inputPlaceholder')}
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                style={{
                  width: '100%',
                  paddingLeft: '3rem',
                  paddingRight: '2.5rem',
                  paddingTop: '0.875rem',
                  paddingBottom: '0.875rem',
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.75rem',
                  fontSize: '1rem',
                  color: '#374151',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
              {isLoading && (
                <div style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }}>
                  <Loader2 style={{ width: '20px', height: '20px', color: '#3b82f6', animation: 'spin 1s linear infinite' }} />
                </div>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAll}
                style={{
                  padding: '0.875rem 1.25rem',
                  backgroundColor: '#ef4444',
                  border: 'none',
                  borderRadius: '0.75rem',
                  fontSize: '0.875rem',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: '500',
                  transition: 'background-color 0.2s',
                  whiteSpace: 'nowrap'
                }}
                onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#dc2626'; }}
                onMouseOut={(e) => { e.currentTarget.style.backgroundColor = '#ef4444'; }}
              >
                Clear filters
              </button>
            )}
          </div>

          {/* Primary Filters Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#6b7280' }}>
              <Filter style={{ width: '1rem', height: '1rem' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>Filters:</span>
            </div>

            <select
              aria-label="Filter by institution"
              value={resolvedInstitutionSelectValue}
              onChange={(e) => handleInstitutionChange(e.target.value)}
              style={{ ...selectStyle, minWidth: '190px' }}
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

            <select
              aria-label="Filter by department"
              value={resolvedDepartmentSelectValue}
              onChange={(e) => updateParams({ department: e.target.value }, { resetPage: true })}
              style={{ ...selectStyle, minWidth: '170px' }}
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

            <select
              aria-label="Filter by batch"
              value={params.batch}
              onChange={(e) => updateParams({ batch: e.target.value }, { resetPage: true })}
              style={{ ...selectStyle, minWidth: '120px' }}
            >
              <option value="">All Batches</option>
              {params.batch && !filterOptions.graduationYears.includes(params.batch) && (
                <option value={params.batch}>{params.batch}</option>
              )}
              {filterOptions.graduationYears.map((batch) => (
                <option key={batch} value={batch}>
                  {batch}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by employment sector"
              value={params.employmentSector}
              onChange={(e) => updateParams({ employmentSector: e.target.value }, { resetPage: true })}
              style={{ ...selectStyle, minWidth: '150px' }}
            >
              <option value="">All Sectors</option>
              {Object.entries(SECTOR_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            {(filterOptions.cities?.length || params.city) ? (
              <select
                aria-label="Filter by city"
                value={params.city}
                onChange={(e) => updateParams({ city: e.target.value }, { resetPage: true })}
                style={{ ...selectStyle, minWidth: '140px' }}
              >
                <option value="">All Cities</option>
                {params.city && !(filterOptions.cities || []).includes(params.city) && (
                  <option value={params.city}>{params.city}</option>
                )}
                {(filterOptions.cities || []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : null}

            {(filterOptions.companies?.length || params.company) ? (
              <select
                aria-label="Filter by company"
                value={params.company}
                onChange={(e) => updateParams({ company: e.target.value }, { resetPage: true })}
                style={{ ...selectStyle, minWidth: '160px' }}
              >
                <option value="">All Companies</option>
                {params.company && !(filterOptions.companies || []).includes(params.company) && (
                  <option value={params.company}>{params.company}</option>
                )}
                {(filterOptions.companies || []).slice(0, 60).map((comp) => (
                  <option key={comp} value={comp}>
                    {comp}
                  </option>
                ))}
              </select>
            ) : null}

            <select
              aria-label="Sort alumni"
              value={params.sortBy}
              onChange={(e) => updateParams({ sortBy: e.target.value }, { resetPage: true })}
              style={{ ...selectStyle, minWidth: '150px' }}
            >
              <option value="">Sort: Default</option>
              <option value="name:asc">Name (A–Z)</option>
              <option value="passoutYear:desc">Batch (Newest)</option>
              <option value="passoutYear:asc">Batch (Oldest)</option>
              <option value="createdAt:desc">Recently Added</option>
            </select>
          </div>

          {/* Contribution Quick Toggles */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '0.875rem', alignItems: 'center' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.825rem', color: '#374151', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={params.availableForMentorship}
                onChange={(e) =>
                  updateParams({ availableForMentorship: e.target.checked }, { resetPage: true })
                }
              />
              <span>Available for Mentorship</span>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.825rem', color: '#374151', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={params.availableForReferrals}
                onChange={(e) =>
                  updateParams({ availableForReferrals: e.target.checked }, { resetPage: true })
                }
              />
              <span>Available for Referrals</span>
            </label>
          </div>

          {/* Individual Active Filter Chips */}
          {(params.q ||
            params.institution ||
            params.department ||
            params.batch ||
            params.employmentSector ||
            params.city ||
            params.company ||
            params.availableForMentorship ||
            params.availableForReferrals) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.875rem' }}>
              {params.q && (
                <span style={chipStyle}>
                  Search: &ldquo;{params.q}&rdquo;
                  <button
                    type="button"
                    aria-label="Remove search filter"
                    onClick={() => {
                      setInputQuery('');
                      updateParams({ q: '' }, { resetPage: true });
                    }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}

              {params.institution && (
                <span style={chipStyle}>
                  {matchedInstitutionOption?.shortName || params.institution}
                  <button
                    type="button"
                    aria-label="Remove institution filter"
                    onClick={() => updateParams({ institution: '' }, { resetPage: true })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}

              {params.department && (
                <span style={chipStyle}>
                  {matchedDepartmentOption?.name || params.department}
                  <button
                    type="button"
                    aria-label="Remove department filter"
                    onClick={() => updateParams({ department: '' }, { resetPage: true })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}

              {params.batch && (
                <span style={chipStyle}>
                  Batch {params.batch}
                  <button
                    type="button"
                    aria-label="Remove batch filter"
                    onClick={() => updateParams({ batch: '' }, { resetPage: true })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}

              {params.employmentSector && (
                <span style={chipStyle}>
                  {SECTOR_LABELS[params.employmentSector] || params.employmentSector}
                  <button
                    type="button"
                    aria-label="Remove sector filter"
                    onClick={() => updateParams({ employmentSector: '' }, { resetPage: true })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}

              {params.city && (
                <span style={chipStyle}>
                  City: {params.city}
                  <button
                    type="button"
                    aria-label="Remove city filter"
                    onClick={() => updateParams({ city: '' }, { resetPage: true })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}

              {params.company && (
                <span style={chipStyle}>
                  Company: {params.company}
                  <button
                    type="button"
                    aria-label="Remove company filter"
                    onClick={() => updateParams({ company: '' }, { resetPage: true })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}

              {params.availableForMentorship && (
                <span style={chipStyle}>
                  Mentors
                  <button
                    type="button"
                    aria-label="Remove mentorship filter"
                    onClick={() => updateParams({ availableForMentorship: false }, { resetPage: true })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}

              {params.availableForReferrals && (
                <span style={chipStyle}>
                  Referrals
                  <button
                    type="button"
                    aria-label="Remove referrals filter"
                    onClick={() => updateParams({ availableForReferrals: false }, { resetPage: true })}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1d4ed8', display: 'inline-flex', padding: 0 }}
                  >
                    <X style={{ width: '0.75rem', height: '0.75rem' }} />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Results Count */}
          {!isLoading && !error && hasLoadedOnce && (
            <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
              <span>
                Showing <strong>{alumni.length}</strong> of <strong>{pagination.total}</strong> alumni
              </span>
            </div>
          )}
          {isLoading && (
            <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
              <span>Loading...</span>
            </div>
          )}
        </motion.div>

        {/* Error State */}
        {!isLoading && error && (
          <div
            role="alert"
            style={{
              textAlign: 'center',
              padding: '2rem',
              backgroundColor: '#fef2f2',
              borderRadius: '0.75rem',
              border: '1px solid #fecaca',
              marginBottom: '2rem'
            }}
          >
            <p style={{ color: '#dc2626', marginBottom: '1rem', fontWeight: '500' }}>{error}</p>
            <button
              type="button"
              onClick={() => void executeSearch()}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && alumni.length === 0 && !error && (
          <div style={{ textAlign: 'center', padding: '4rem' }}>
            <Loader2 style={{ width: '3rem', height: '3rem', color: '#3b82f6', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
            <p style={{ marginTop: '1rem', color: '#6b7280' }}>Loading alumni...</p>
          </div>
        )}

        {/* Alumni Grid */}
        {!isLoading && !error && alumni.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {alumni.map((alumniItem, index) => (
              <AlumniCard
                key={alumniItem.publicId || alumniItem._id}
                alumni={alumniItem}
                index={index}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && hasLoadedOnce && alumni.length === 0 && (
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              backgroundColor: '#f3f4f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}>
              <GraduationCap style={{ width: '40px', height: '40px', color: '#9ca3af' }} />
            </div>
            <p style={{ fontSize: '1.25rem', color: '#374151', marginBottom: '0.5rem', fontWeight: '500' }}>
              No alumni found
            </p>
            <p style={{ fontSize: '1rem', color: '#6b7280', marginBottom: '1.5rem' }}>
              {hasActiveFilters
                ? 'Try adjusting your search filters to find more alumni.'
                : 'No approved alumni yet. Check back soon!'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearAll}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Clear all filters
              </button>
            )}
          </div>
        )}

        {/* Pagination */}
        {!error && pagination.pages > 1 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '0.5rem',
            marginTop: '2rem'
          }}>
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(1, params.page - 1))}
              disabled={params.page <= 1}
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: params.page <= 1 ? '#f3f4f6' : 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                color: params.page <= 1 ? '#9ca3af' : '#374151',
                cursor: params.page <= 1 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}
            >
              <ChevronLeft style={{ width: '1rem', height: '1rem' }} />
              Previous
            </button>

            <div style={{ display: 'flex', gap: '0.25rem' }}>
              {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => {
                let pageNum;
                if (pagination.pages <= 5) {
                  pageNum = i + 1;
                } else if (params.page <= 3) {
                  pageNum = i + 1;
                } else if (params.page >= pagination.pages - 2) {
                  pageNum = pagination.pages - 4 + i;
                } else {
                  pageNum = params.page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => handlePageChange(pageNum)}
                    style={{
                      width: '2.5rem',
                      height: '2.5rem',
                      backgroundColor: params.page === pageNum ? '#3b82f6' : 'white',
                      border: '1px solid',
                      borderColor: params.page === pageNum ? '#3b82f6' : '#e5e7eb',
                      borderRadius: '0.5rem',
                      color: params.page === pageNum ? 'white' : '#374151',
                      cursor: 'pointer',
                      fontWeight: params.page === pageNum ? '600' : '400'
                    }}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handlePageChange(Math.min(pagination.pages, params.page + 1))}
              disabled={params.page >= pagination.pages}
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: params.page >= pagination.pages ? '#f3f4f6' : 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                color: params.page >= pagination.pages ? '#9ca3af' : '#374151',
                cursor: params.page >= pagination.pages ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem'
              }}
            >
              Next
              <ChevronRight style={{ width: '1rem', height: '1rem' }} />
            </button>
          </div>
        )}
      </div>

      {/* CSS for spinner animation */}
      <style jsx global>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
