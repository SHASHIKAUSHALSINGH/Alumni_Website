"use client";

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, ChevronLeft, ChevronRight, Filter, MapPin, Briefcase, Building2, GraduationCap } from 'lucide-react';

// Mock data for alumni
const allAlumni = [
  { id: 1, name: 'Dr. Sarah Johnson', batch: '2010', department: 'Computer Science', role: 'Chief Technology Officer', company: 'TechCorp Inc.', location: 'San Francisco, USA' },
  { id: 2, name: 'Michael Chen', batch: '2012', department: 'Mechanical Engineering', role: 'Founder & CEO', company: 'StartupHub', location: 'Singapore' },
  { id: 3, name: 'Priya Sharma', batch: '2015', department: 'Physics', role: 'Research Scientist', company: 'NASA', location: 'Houston, USA' },
  { id: 4, name: 'Rajesh Kumar', batch: '2008', department: 'Electronics', role: 'Senior Manager', company: 'Google', location: 'Bangalore, India' },
  { id: 5, name: 'Emily White', batch: '2013', department: 'Civil Engineering', role: 'Project Manager', company: 'BuildCorp', location: 'London, UK' },
  { id: 6, name: 'David Lee', batch: '2011', department: 'Computer Science', role: 'Data Scientist', company: 'Amazon', location: 'Seattle, USA' },
  { id: 7, name: 'Aisha Patel', batch: '2014', department: 'Biotechnology', role: 'Lead Researcher', company: 'Pfizer', location: 'New York, USA' },
  { id: 8, name: 'James Brown', batch: '2009', department: 'Electrical Engineering', role: 'VP Engineering', company: 'Tesla', location: 'Austin, USA' },
  { id: 9, name: 'Sofia Martinez', batch: '2016', department: 'Chemistry', role: 'Product Manager', company: 'BASF', location: 'Munich, Germany' },
  { id: 10, name: 'Alex Kim', batch: '2010', department: 'Computer Science', role: 'Software Architect', company: 'Microsoft', location: 'Redmond, USA' },
  { id: 11, name: 'Maria Garcia', batch: '2012', department: 'Mathematics', role: 'Quantitative Analyst', company: 'Goldman Sachs', location: 'New York, USA' },
  { id: 12, name: 'John Smith', batch: '2017', department: 'Mechanical Engineering', role: 'Design Engineer', company: 'Boeing', location: 'Chicago, USA' },
  { id: 13, name: 'Lisa Wang', batch: '2011', department: 'Computer Science', role: 'Engineering Manager', company: 'Meta', location: 'Menlo Park, USA' },
  { id: 14, name: 'Robert Taylor', batch: '2008', department: 'Civil Engineering', role: 'Director', company: 'Bechtel', location: 'San Francisco, USA' },
  { id: 15, name: 'Angela Davis', batch: '2015', department: 'Physics', role: 'Professor', company: 'MIT', location: 'Boston, USA' },
  { id: 16, name: 'Kevin Wilson', batch: '2013', department: 'Electronics', role: 'Hardware Engineer', company: 'Apple', location: 'Cupertino, USA' },
  { id: 17, name: 'Jennifer Lopez', batch: '2014', department: 'Business', role: 'CEO', company: 'FinTech Inc.', location: 'Miami, USA' },
  { id: 18, name: 'William Davis', batch: '2009', department: 'Computer Science', role: 'CTO', company: 'Stripe', location: 'San Francisco, USA' },
  { id: 19, name: 'Emma Thompson', batch: '2016', department: 'Marketing', role: 'CMO', company: 'Spotify', location: 'Stockholm, Sweden' },
  { id: 20, name: 'Chris Anderson', batch: '2011', department: 'Physics', role: 'Research Director', company: 'CERN', location: 'Geneva, Switzerland' },
  { id: 21, name: 'Olivia Brown', batch: '2013', department: 'Medicine', role: 'Chief Surgeon', company: 'Mayo Clinic', location: 'Rochester, USA' },
  { id: 22, name: 'Daniel Harris', batch: '2010', department: 'Finance', role: 'Portfolio Manager', company: 'BlackRock', location: 'New York, USA' },
  { id: 23, name: 'Sophia Lee', batch: '2015', department: 'Design', role: 'Head of Design', company: 'Airbnb', location: 'San Francisco, USA' },
  { id: 24, name: 'Matthew Clark', batch: '2012', department: 'Engineering', role: 'Principal Engineer', company: 'Netflix', location: 'Los Gatos, USA' },
  { id: 25, name: 'Isabella Moore', batch: '2014', department: 'Law', role: 'Partner', company: 'Davis Polk', location: 'New York, USA' },
  { id: 26, name: 'Andrew Johnson', batch: '2008', department: 'Architecture', role: 'Principal Architect', company: 'Foster + Partners', location: 'London, UK' },
  { id: 27, name: 'Mia Williams', batch: '2017', department: 'Data Science', role: 'ML Engineer', company: 'OpenAI', location: 'San Francisco, USA' },
  { id: 28, name: 'Ryan Miller', batch: '2011', department: 'Aerospace', role: 'Systems Engineer', company: 'SpaceX', location: 'Hawthorne, USA' },
  { id: 29, name: 'Charlotte Jackson', batch: '2013', department: 'Psychology', role: 'Clinical Director', company: 'Stanford Hospital', location: 'Palo Alto, USA' },
  { id: 30, name: 'Nathan Wright', batch: '2016', department: 'Robotics', role: 'Robotics Engineer', company: 'Boston Dynamics', location: 'Waltham, USA' },
  { id: 31, name: 'Ava Martinez', batch: '2010', department: 'Biomedical', role: 'Research Lead', company: 'Genentech', location: 'South San Francisco, USA' },
  { id: 32, name: 'Ethan Thomas', batch: '2012', department: 'Energy', role: 'VP Operations', company: 'Shell', location: 'Houston, USA' },
  { id: 33, name: 'Grace Taylor', batch: '2014', department: 'Environmental', role: 'Sustainability Lead', company: 'Patagonia', location: 'Ventura, USA' },
  { id: 34, name: 'Lucas Anderson', batch: '2009', department: 'Materials Science', role: 'Senior Scientist', company: '3M', location: 'St. Paul, USA' },
  { id: 35, name: 'Chloe White', batch: '2015', department: 'Journalism', role: 'Editor-in-Chief', company: 'The New York Times', location: 'New York, USA' },
];

const departments = ['All Departments', 'Computer Science', 'Mechanical Engineering', 'Physics', 'Electronics', 'Civil Engineering', 'Biotechnology', 'Electrical Engineering', 'Chemistry', 'Mathematics', 'Business', 'Marketing', 'Medicine', 'Finance', 'Design', 'Law', 'Architecture', 'Data Science', 'Aerospace', 'Psychology', 'Robotics', 'Biomedical', 'Energy', 'Environmental', 'Materials Science', 'Journalism'];
const batches = ['All Batches', '2008', '2009', '2010', '2011', '2012', '2013', '2014', '2015', '2016', '2017'];
const locations = ['All Locations', 'USA', 'India', 'Singapore', 'UK', 'Germany', 'Switzerland', 'Sweden'];

// 10 rows × 3 cards = 30 items per page
const ITEMS_PER_PAGE = 30;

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
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All Departments');
  const [selectedBatch, setSelectedBatch] = useState('All Batches');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [currentPage, setCurrentPage] = useState(1);
  const [isSearching, setIsSearching] = useState(false);

  // Debounce search query
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // Filter alumni based on search and filters
  const filteredAlumni = useMemo(() => {
    setIsSearching(true);
    
    const result = allAlumni.filter((alumni) => {
      const matchesSearch = 
        alumni.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        alumni.company.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        alumni.role.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
        alumni.location.toLowerCase().includes(debouncedSearchQuery.toLowerCase());
      
      const matchesDepartment = selectedDepartment === 'All Departments' || alumni.department === selectedDepartment;
      const matchesBatch = selectedBatch === 'All Batches' || alumni.batch === selectedBatch;
      const matchesLocation = selectedLocation === 'All Locations' || alumni.location.includes(selectedLocation.replace('USA', 'USA'));
      
      return matchesSearch && matchesDepartment && matchesBatch && matchesLocation;
    });

    setTimeout(() => setIsSearching(false), 100);
    return result;
  }, [debouncedSearchQuery, selectedDepartment, selectedBatch, selectedLocation]);

  // Pagination
  const totalPages = Math.ceil(filteredAlumni.length / ITEMS_PER_PAGE);
  const paginatedAlumni = filteredAlumni.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchQuery, selectedDepartment, selectedBatch, selectedLocation]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedDepartment('All Departments');
    setSelectedBatch('All Batches');
    setSelectedLocation('All Locations');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchQuery || selectedDepartment !== 'All Departments' || selectedBatch !== 'All Batches' || selectedLocation !== 'All Locations';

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
          Search and connect with {allAlumni.length}+ alumni from around the world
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
          {/* Search Input */}
          <div style={{ position: 'relative', marginBottom: '1rem' }}>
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
            {isSearching && (
              <div style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)' }}>
                <div style={{ width: '20px', height: '20px', border: '2px solid #e5e7eb', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
              </div>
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
                minWidth: '160px'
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

            <select 
              value={selectedLocation} 
              onChange={(e) => setSelectedLocation(e.target.value)}
              style={{
                padding: '0.625rem 1rem',
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                color: '#374151',
                cursor: 'pointer',
                outline: 'none',
                minWidth: '140px'
              }}
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                style={{
                  padding: '0.625rem 1rem',
                  backgroundColor: 'transparent',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  color: '#ef4444',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                Clear All
              </button>
            )}
          </div>

          {/* Results Count */}
          <div style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
            Showing <strong>{paginatedAlumni.length}</strong> of <strong>{filteredAlumni.length}</strong> alumni
          </div>
        </motion.div>

        {/* Alumni Grid - 3 cards per row */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(3, 1fr)', 
          gap: '1.5rem',
          marginBottom: '2rem'
        }}>
          {paginatedAlumni.map((alumni, index) => (
            <motion.div
              key={alumni.id}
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
              {/* Name and Batch */}
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '0.25rem' }}>
                {alumni.name}
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '1rem' }}>
                <GraduationCap style={{ width: '0.875rem', height: '0.875rem', color: '#9ca3af' }} />
                <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Batch of {alumni.batch}</span>
              </div>

              {/* Department */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Building2 style={{ width: '1rem', height: '1rem', color: '#9ca3af' }} />
                <span style={{ fontSize: '0.875rem', color: '#374151' }}>{alumni.department}</span>
              </div>

              {/* Role and Company */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Briefcase style={{ width: '1rem', height: '1rem', color: '#9ca3af' }} />
                <span style={{ fontSize: '0.875rem', color: '#374151' }}>
                  {alumni.role} <span style={{ color: '#3b82f6' }}>at {alumni.company}</span>
                </span>
              </div>

              {/* Location */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <MapPin style={{ width: '1rem', height: '1rem', color: '#9ca3af' }} />
                <span style={{ fontSize: '0.875rem', color: '#374151' }}>{alumni.location}</span>
              </div>

              {/* Connect Button */}
              <button
                style={{
                  width: '100%',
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
            </motion.div>
          ))}
        </div>

        {/* Empty State */}
        {filteredAlumni.length === 0 && (
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <p style={{ fontSize: '1.125rem', color: '#6b7280', marginBottom: '1rem' }}>
              No alumni found matching your criteria.
            </p>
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
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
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
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  style={{
                    width: '2.5rem',
                    height: '2.5rem',
                    backgroundColor: currentPage === page ? '#3b82f6' : 'white',
                    border: '1px solid',
                    borderColor: currentPage === page ? '#3b82f6' : '#e5e7eb',
                    borderRadius: '0.5rem',
                    color: currentPage === page ? 'white' : '#374151',
                    cursor: 'pointer',
                    fontWeight: currentPage === page ? '600' : '400'
                  }}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: '0.5rem 0.75rem',
                backgroundColor: currentPage === totalPages ? '#f3f4f6' : 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                color: currentPage === totalPages ? '#9ca3af' : '#374151',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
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
