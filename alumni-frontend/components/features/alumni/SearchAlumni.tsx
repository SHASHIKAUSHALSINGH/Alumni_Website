"use client";

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, ChevronLeft, ChevronRight, Filter, MapPin, Briefcase, Building2, GraduationCap, Loader2 } from 'lucide-react';
import { alumniApi } from '@/lib/api';
import { t } from '@/lib/i18n';
import AlumniCard from '@/components/common/AlumniCard';

// Alumni interface matching API response
interface Alumni {
  _id: string;
  name: string;
  email: string;
  phone: string;
  batch: string;
  department: string;
  role: string;
  company: string;
  location: string;
  linkedin: string;
  bio: string;
  photo: string;
  status: string;
}

interface Pagination {
  total: number;
  page: number;
  pages: number;
  limit: number;
}

// Filter options - these can be expanded based on your data
const departments = [
  'All Departments',
  'Computer Science',
  'Mechanical Engineering',
  'Electronics Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Chemical Engineering',
  'Physics',
  'Chemistry',
  'Mathematics',
  'Biotechnology',
  'Information Technology'
];

const batches = [
  'All Batches',
  '2024', '2023', '2022', '2021', '2020',
  '2019', '2018', '2017', '2016', '2015',
  '2014', '2013', '2012', '2011', '2010',
  '2009', '2008', '2007', '2006', '2005'
];

const ITEMS_PER_PAGE = 12;

// Custom hook for debouncing
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default function SearchAlumni() {
  const [alumni, setAlumni] = useState<Alumni[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, pages: 0, limit: ITEMS_PER_PAGE });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All Departments');
  const [selectedBatch, setSelectedBatch] = useState('All Batches');
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce search query
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // Fetch alumni from API
  const fetchAlumni = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Build params for API call
      const params: Record<string, string | number> = {
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      };
      
      if (selectedDepartment !== 'All Departments') {
        params.department = selectedDepartment;
      }
      
      if (selectedBatch !== 'All Batches') {
        params.batch = selectedBatch;
      }

      let response;
      
      // If there's a search query, use search endpoint
      if (debouncedSearchQuery.trim()) {
        response = await alumniApi.search(debouncedSearchQuery, currentPage, ITEMS_PER_PAGE);
      } else {
        // Otherwise use the regular getAlumni with filters
        response = await alumniApi.getAlumni(params);
      }
      
      setAlumni(response.data || []);
      setPagination(response.pagination || { total: 0, page: 1, pages: 0, limit: ITEMS_PER_PAGE });
    } catch (err) {
      console.error('Error fetching alumni:', err);
      setError(err instanceof Error ? err.message : 'Failed to load alumni');
      setAlumni([]);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, selectedDepartment, selectedBatch, debouncedSearchQuery]);

  // Fetch alumni when filters or page change
  useEffect(() => {
    fetchAlumni();
  }, [fetchAlumni]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchQuery, selectedDepartment, selectedBatch]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedDepartment('All Departments');
    setSelectedBatch('All Batches');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchQuery || selectedDepartment !== 'All Departments' || selectedBatch !== 'All Batches';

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
          {/* Search Input and Clear Filters - Same Row */}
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
                placeholder={t('search.inputPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ 
                  width: '100%',
                  paddingLeft: '3rem',
                  paddingRight: '1rem',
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

            {/* Clear Filters Button - Aligned with Search Bar */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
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
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#dc2626'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
              >
                Clear filters
              </button>
            )}
          </div>

          {/* Filters Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#6b7280' }}>
              <Filter style={{ width: '1rem', height: '1rem' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>Filters:</span>
            </div>
            
            <select 
              value={selectedDepartment} 
              onChange={(e) => setSelectedDepartment(e.target.value)}
              style={{
                padding: '0.625rem 1rem',
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                color: '#374151',
                cursor: 'pointer',
                outline: 'none',
                minWidth: '180px'
              }}
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>

            <select 
              value={selectedBatch} 
              onChange={(e) => setSelectedBatch(e.target.value)}
              style={{
                padding: '0.625rem 1rem',
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                color: '#374151',
                cursor: 'pointer',
                outline: 'none',
                minWidth: '120px'
              }}
            >
              {batches.map((batch) => (
                <option key={batch} value={batch}>{batch}</option>
              ))}
            </select>
          </div>

          {/* Results Count */}
          <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
            {isLoading ? (
              <span>Loading...</span>
            ) : (
              <span>
                Showing <strong>{alumni.length}</strong> of <strong>{pagination.total}</strong> alumni
              </span>
            )}
          </div>
        </motion.div>

        {/* Error State */}
        {error && (
          <div style={{ 
            textAlign: 'center', 
            padding: '2rem', 
            backgroundColor: '#fef2f2',
            borderRadius: '0.75rem',
            border: '1px solid #fecaca',
            marginBottom: '2rem'
          }}>
            <p style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</p>
            <button
              onClick={fetchAlumni}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '0.5rem',
                cursor: 'pointer'
              }}
            >
              Try Again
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

        {/* Alumni Grid - Responsive cards per row */}
        {!isLoading && !error && alumni.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {alumni.map((alumniItem, index) => (
              <AlumniCard
                key={alumniItem._id}
                alumni={alumniItem}
                index={index}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && alumni.length === 0 && (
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
                onClick={clearFilters}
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
        {pagination.pages > 1 && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            gap: '0.5rem',
            marginTop: '2rem'
          }}>
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: currentPage === 1 ? '#f3f4f6' : 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                color: currentPage === 1 ? '#9ca3af' : '#374151',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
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
                // Show pages around current page
                let pageNum;
                if (pagination.pages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= pagination.pages - 2) {
                  pageNum = pagination.pages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    style={{
                      width: '2.5rem',
                      height: '2.5rem',
                      backgroundColor: currentPage === pageNum ? '#3b82f6' : 'white',
                      border: '1px solid',
                      borderColor: currentPage === pageNum ? '#3b82f6' : '#e5e7eb',
                      borderRadius: '0.5rem',
                      color: currentPage === pageNum ? 'white' : '#374151',
                      cursor: 'pointer',
                      fontWeight: currentPage === pageNum ? '600' : '400'
                    }}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setCurrentPage(p => Math.min(pagination.pages, p + 1))}
              disabled={currentPage === pagination.pages}
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: currentPage === pagination.pages ? '#f3f4f6' : 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                color: currentPage === pagination.pages ? '#9ca3af' : '#374151',
                cursor: currentPage === pagination.pages ? 'not-allowed' : 'pointer',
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
        
        @media (max-width: 1024px) {
          div[style*="gridTemplateColumns: repeat(3, 1fr)"] {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        
        @media (max-width: 640px) {
          div[style*="gridTemplateColumns: repeat(3, 1fr)"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
