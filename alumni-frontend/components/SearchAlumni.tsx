"use client";

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, ChevronLeft, ChevronRight, Filter, MapPin, Briefcase, Building2, GraduationCap, Loader2 } from 'lucide-react';
import { alumniApi } from '@/lib/api';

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
          Alumni Directory
        </h1>
        <p style={{ fontSize: '1.125rem', color: 'rgba(255,255,255,0.9)' }}>
          Search and connect with {pagination.total}+ alumni from around the world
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
                placeholder="Search by name, company, role, or location..."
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

        {/* Alumni Grid - 3 cards per row */}
        {!isLoading && !error && alumni.length > 0 && (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(3, 1fr)', 
            gap: '1.5rem',
            marginBottom: '2rem'
          }}>
            {alumni.map((alumniItem, index) => (
              <motion.div
                key={alumniItem._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.02 }}
                style={{ 
                  backgroundColor: 'white', 
                  borderRadius: '0.75rem', 
                  padding: '1.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  border: '1px solid #e5e7eb',
                  transition: 'all 0.2s'
                }}
              >
                {/* Photo and Name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                  {alumniItem.photo ? (
                    <img 
                      src={alumniItem.photo} 
                      alt={alumniItem.name}
                      style={{ 
                        width: '48px', 
                        height: '48px', 
                        borderRadius: '50%', 
                        objectFit: 'cover',
                        border: '2px solid #e5e7eb'
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      backgroundColor: '#3b82f6',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: '600',
                      fontSize: '1.125rem'
                    }}>
                      {alumniItem.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '0.125rem' }}>
                      {alumniItem.name}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <GraduationCap style={{ width: '0.875rem', height: '0.875rem', color: '#9ca3af' }} />
                      <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Batch of {alumniItem.batch}</span>
                    </div>
                  </div>
                </div>

                {/* Department */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Building2 style={{ width: '1rem', height: '1rem', color: '#9ca3af' }} />
                  <span style={{ fontSize: '0.875rem', color: '#374151' }}>{alumniItem.department}</span>
                </div>

                {/* Role and Company */}
                {(alumniItem.role || alumniItem.company) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <Briefcase style={{ width: '1rem', height: '1rem', color: '#9ca3af' }} />
                    <span style={{ fontSize: '0.875rem', color: '#374151' }}>
                      {alumniItem.role || 'N/A'} {alumniItem.company && <span style={{ color: '#3b82f6' }}>at {alumniItem.company}</span>}
                    </span>
                  </div>
                )}

                {/* Location */}
                {alumniItem.location && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <MapPin style={{ width: '1rem', height: '1rem', color: '#9ca3af' }} />
                    <span style={{ fontSize: '0.875rem', color: '#374151' }}>{alumniItem.location}</span>
                  </div>
                )}

                {/* Connect Button */}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {alumniItem.linkedin && (
                    <a
                      href={alumniItem.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        flex: 1,
                        padding: '0.625rem 1rem',
                        backgroundColor: '#0077b5',
                        color: 'white',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        border: 'none',
                        borderRadius: '0.5rem',
                        cursor: 'pointer',
                        textAlign: 'center',
                        textDecoration: 'none',
                        transition: 'all 0.2s'
                      }}
                    >
                      LinkedIn
                    </a>
                  )}
                  <button
                    style={{
                      flex: 1,
                      padding: '0.625rem 1rem',
                      backgroundColor: 'transparent',
                      color: '#374151',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      border: '1px solid #e5e7eb',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.backgroundColor = '#f3f4f6';
                      e.currentTarget.style.borderColor = '#d1d5db';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.borderColor = '#e5e7eb';
                    }}
                  >
                    Connect
                  </button>
                </div>
              </motion.div>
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
