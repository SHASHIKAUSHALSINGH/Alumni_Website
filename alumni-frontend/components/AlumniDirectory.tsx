"use client";

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, MapPin, Briefcase, Building2 } from 'lucide-react';
import { ImageWithFallback } from '@/components/figma/ImageWithFallback';

const mockAlumni = [
  {
    id: 1,
    name: 'Dr. Sarah Johnson',
    batch: '2010',
    department: 'Computer Science',
    role: 'Chief Technology Officer',
    company: 'TechCorp Inc.',
    location: 'San Francisco, USA',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&crop=face',
  },
  {
    id: 2,
    name: 'Michael Chen',
    batch: '2012',
    department: 'Mechanical Engineering',
    role: 'Founder & CEO',
    company: 'StartupHub',
    location: 'Singapore',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face',
  },
  {
    id: 3,
    name: 'Priya Sharma',
    batch: '2015',
    department: 'Physics',
    role: 'Research Scientist',
    company: 'NASA',
    location: 'Houston, USA',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop&crop=face',
  },
  {
    id: 4,
    name: 'Rajesh Kumar',
    batch: '2008',
    department: 'Electronics',
    role: 'Senior Manager',
    company: 'Google',
    location: 'Bangalore, India',
    image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
  },
  {
    id: 5,
    name: 'Emily White',
    batch: '2013',
    department: 'Civil Engineering',
    role: 'Project Manager',
    company: 'BuildCorp',
    location: 'London, UK',
    image: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&crop=face',
  },
  {
    id: 6,
    name: 'David Lee',
    batch: '2011',
    department: 'Computer Science',
    role: 'Data Scientist',
    company: 'Amazon',
    location: 'Seattle, USA',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face',
  },
];

const departments = ['All', 'Computer Science', 'Mechanical Engineering', 'Physics', 'Electronics', 'Civil Engineering'];
const batches = ['All', '2008', '2010', '2011', '2012', '2013', '2015'];

interface AlumniDirectoryProps {
  hideHeader?: boolean;
}

export default function AlumniDirectory({ hideHeader = false }: AlumniDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedBatch, setSelectedBatch] = useState('All');

  const filteredAlumni = mockAlumni.filter((alumni) => {
    const matchesSearch = alumni.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         alumni.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         alumni.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDepartment = selectedDepartment === 'All' || alumni.department === selectedDepartment;
    const matchesBatch = selectedBatch === 'All' || alumni.batch === selectedBatch;
    
    return matchesSearch && matchesDepartment && matchesBatch;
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
            <h1 style={{ fontSize: '2.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>Alumni Directory</h1>
            <p style={{ fontSize: '1.25rem', color: 'rgba(191, 219, 254, 1)' }}>
              Connect with {mockAlumni.length}+ alumni from around the world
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
            <div style={{ gridColumn: 'span 2' }} className="relative">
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
                placeholder="Search by name, company, or location..."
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
                  outline: 'none'
                }}
              />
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
            <span style={{ fontWeight: '500' }}>Showing {filteredAlumni.length} results</span>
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

        {/* Alumni Grid */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(1, 1fr)', 
          gap: '2rem' 
        }} className="md:grid-cols-2 lg:grid-cols-3">
          {filteredAlumni.map((alumni, index) => (
            <motion.div
              key={alumni.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -8, transition: { duration: 0.2 } }}
              style={{ 
                backgroundColor: '#ffffff', 
                borderRadius: '1rem', 
                boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
                overflow: 'hidden',
                border: '1px solid #e5e7eb'
              }}
            >
              <div style={{ 
                aspectRatio: '1', 
                overflow: 'hidden', 
                background: 'linear-gradient(135deg, #f3f4f6, #e5e7eb)' 
              }}>
                <ImageWithFallback
                  src={alumni.image}
                  alt={alumni.name}
                  className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                />
              </div>
              <div style={{ padding: '1.5rem' }}>
                <h3 style={{ 
                  fontSize: '1.25rem', 
                  fontWeight: 'bold', 
                  color: '#111827',
                  marginBottom: '0.5rem'
                }}>{alumni.name}</h3>
                <span style={{
                  display: 'inline-block',
                  backgroundColor: '#ede9fe',
                  color: '#7c3aed',
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  marginBottom: '1rem'
                }}>
                  Batch of {alumni.batch}
                </span>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <Building2 style={{ width: '1rem', height: '1rem', marginTop: '0.125rem', flexShrink: 0, color: '#9ca3af' }} />
                    <span style={{ color: '#4b5563' }}>{alumni.department}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <Briefcase style={{ width: '1rem', height: '1rem', marginTop: '0.125rem', flexShrink: 0, color: '#9ca3af' }} />
                    <div>
                      <p style={{ fontWeight: '500', color: '#111827' }}>{alumni.role}</p>
                      <p style={{ color: '#2563eb', fontWeight: '500' }}>{alumni.company}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <MapPin style={{ width: '1rem', height: '1rem', marginTop: '0.125rem', flexShrink: 0, color: '#9ca3af' }} />
                    <span style={{ color: '#4b5563' }}>{alumni.location}</span>
                  </div>
                </div>

                <button style={{
                  width: '100%',
                  marginTop: '1.5rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: '#111827',
                  color: 'white',
                  fontWeight: '500',
                  borderRadius: '0.75rem',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#1f2937'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#111827'}
                >
                  Connect
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredAlumni.length === 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ textAlign: 'center', padding: '4rem 0' }}
          >
            <p style={{ color: '#6b7280', fontSize: '1.125rem' }}>No alumni found matching your criteria.</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedDepartment('All');
                setSelectedBatch('All');
              }}
              style={{
                marginTop: '1rem',
                color: '#2563eb',
                fontWeight: '500',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Clear all filters
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
