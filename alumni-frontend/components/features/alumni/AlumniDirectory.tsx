"use client";

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, MapPin, Briefcase, Building2, Loader2, GraduationCap } from 'lucide-react';
import { ImageWithFallback } from '@/components/common/ImageWithFallback';
import AlumniCard from '@/components/common/AlumniCard';
import { alumniApi } from '@/lib/api';
import { t } from '@/lib/i18n';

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

const departments = [
  'All',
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
  'All',
  '2024', '2023', '2022', '2021', '2020',
  '2019', '2018', '2017', '2016', '2015',
  '2014', '2013', '2012', '2011', '2010',
  '2009', '2008', '2007', '2006', '2005'
];

interface AlumniDirectoryProps {
  hideHeader?: boolean;
}

export default function AlumniDirectory({ hideHeader = false }: AlumniDirectoryProps) {
  const [alumni, setAlumni] = useState<Alumni[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, pages: 0, limit: 12 });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedBatch, setSelectedBatch] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch alumni from API
  const fetchAlumni = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Build params for API call
      const params: Record<string, string | number> = {
        page: 1,
        limit: 50, // Get more alumni for directory view
      };
      
      if (selectedDepartment !== 'All') {
        params.department = selectedDepartment;
      }
      
      if (selectedBatch !== 'All') {
        params.batch = selectedBatch;
      }

      let response;
      
      // If there's a search query, use search endpoint
      if (searchQuery.trim()) {
        response = await alumniApi.search(searchQuery, 1, 50);
      } else {
        // Otherwise use the regular getAlumni with filters
        response = await alumniApi.getAlumni(params);
      }
      
      setAlumni(response.data || []);
      setPagination(response.pagination || { total: 0, page: 1, pages: 0, limit: 50 });
    } catch (err) {
      console.error('Error fetching alumni:', err);
      setError(err instanceof Error ? err.message : 'Failed to load alumni');
      setAlumni([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDepartment, selectedBatch, searchQuery]);

  // Fetch alumni on component mount and when filters change
  useEffect(() => {
    fetchAlumni();
  }, [fetchAlumni]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAlumni();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter alumni locally for instant feedback (in addition to API filtering)
  const filteredAlumni = alumni.filter((alumniItem) => {
    const matchesSearch = searchQuery === '' || 
      alumniItem.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (alumniItem.company && alumniItem.company.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (alumniItem.location && alumniItem.location.toLowerCase().includes(searchQuery.toLowerCase()));
    
    return matchesSearch;
  });

  return (
    <div style={{ backgroundColor: '#f9fafb', minHeight: hideHeader ? 'auto' : '100vh' }}>
      {/* Header - Only show if not hidden */}
      {!hideHeader && (
        <div style={{ 
          background: 'linear-gradient(to right, #2563eb, #7c3aed)', 
          color: 'white', 
          padding: '4rem 0' 
        }}>
          <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '0 1rem' }}>
            <h1 style={{ fontSize: '2.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>{t('alumni.directoryTitle')}</h1>
            <p style={{ fontSize: '1.25rem', color: 'rgba(191, 219, 254, 1)' }}>
              {t('alumni.directorySubtitle')}
            </p>
          </div>
        </div>
      )}

      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '3rem 1rem' }}>
        {/* Search and Filters Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{ 
            backgroundColor: '#ffffff', 
            borderRadius: '1rem', 
            boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
            padding: '1.5rem', 
            marginBottom: '2.5rem',
            border: '1px solid #e5e7eb'
          }}
        >
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(1, 1fr)', 
            gap: '1rem' 
          }} className="md:grid-cols-4">
            <div style={{ gridColumn: 'span 2', position: 'relative' }}>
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
                placeholder={t('alumni.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ 
                  width: '100%',
                  paddingLeft: '3rem',
                  paddingRight: '1rem',
                  paddingTop: '0.75rem',
                  paddingBottom: '0.75rem',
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
                <Loader2 style={{ 
                  position: 'absolute', 
                  right: '1rem', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  color: '#3b82f6',
                  width: '1.25rem',
                  height: '1.25rem',
                  animation: 'spin 1s linear infinite'
                }} />
              )}
            </div>

            <select 
              value={selectedDepartment} 
              onChange={(e) => setSelectedDepartment(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '0.75rem',
                fontSize: '1rem',
                color: '#374151',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept === 'All' ? 'All Departments' : dept}
                </option>
              ))}
            </select>

            <select 
              value={selectedBatch} 
              onChange={(e) => setSelectedBatch(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '0.75rem',
                fontSize: '1rem',
                color: '#374151',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              {batches.map((batch) => (
                <option key={batch} value={batch}>
                  {batch === 'All' ? 'All Batches' : `Batch ${batch}`}
                </option>
              ))}
            </select>
          </div>

          <div style={{ 
            marginTop: '1rem', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.75rem',
            fontSize: '0.875rem',
            color: '#6b7280'
          }}>
            {isLoading ? (
              <span>Loading alumni...</span>
            ) : (
              <span style={{ fontWeight: '500' }}>Showing {filteredAlumni.length} results</span>
            )}
            {(selectedDepartment !== 'All' || selectedBatch !== 'All' || searchQuery) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDepartment('All');
                  setSelectedBatch('All');
                }}
                style={{
                  color: '#2563eb',
                  fontWeight: '500',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Clear filters
              </button>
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

        {/* Alumni Grid */}
        {!isLoading && !error && filteredAlumni.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {filteredAlumni.map((alumniItem, index) => (
              <AlumniCard
                key={alumniItem._id}
                alumni={alumniItem}
                index={index}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && filteredAlumni.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ textAlign: 'center', padding: '4rem 0' }}
          >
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
            <p style={{ color: '#374151', fontSize: '1.25rem', fontWeight: '500', marginBottom: '0.5rem' }}>
              No alumni found
            </p>
            <p style={{ color: '#6b7280', fontSize: '1rem', marginBottom: '1.5rem' }}>
              {(selectedDepartment !== 'All' || selectedBatch !== 'All' || searchQuery) 
                ? 'Try adjusting your search filters to find more alumni.'
                : 'No approved alumni yet. Check back soon!'}
            </p>
            {(selectedDepartment !== 'All' || selectedBatch !== 'All' || searchQuery) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDepartment('All');
                  setSelectedBatch('All');
                }}
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Clear all filters
              </button>
            )}
          </motion.div>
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
