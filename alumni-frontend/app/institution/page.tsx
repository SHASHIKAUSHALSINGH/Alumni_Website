"use client";

import { motion } from 'framer-motion';
import { MapPin, Phone, Mail, Globe, Clock, Award, Users, BookOpen, Building2, GraduationCap } from 'lucide-react';
import Link from 'next/link';

export default function InstitutionPage() {
  return (
    <div style={{ backgroundColor: '#f9fafb', minHeight: '100vh' }}>
      {/* Hero Section */}
      <div style={{ 
        background: 'linear-gradient(135deg, #1e3a8a 0%, #7c3aed 100%)', 
        color: 'white', 
        padding: '5rem 1rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{ 
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.05"%3E%3Cpath d="M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
          opacity: 0.3
        }} />
        <div style={{ maxWidth: '80rem', margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ 
                width: '80px', 
                height: '80px', 
                borderRadius: '1rem', 
                backgroundColor: 'rgba(255,255,255,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backdropFilter: 'blur(10px)'
              }}>
                <GraduationCap style={{ width: '48px', height: '48px', color: 'white' }} />
              </div>
              <div>
                <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.25rem' }}>
                  SBP Government Polytechnic Azamgarh
                </h1>
                <p style={{ fontSize: '1.25rem', color: 'rgba(255,255,255,0.8)' }}>
                  Excellence in Engineering & Technology Since 1962
                </p>
              </div>
            </div>
            <p style={{ fontSize: '1.125rem', color: 'rgba(255,255,255,0.9)', maxWidth: '48rem', lineHeight: '1.75' }}>
              A premier institution dedicated to shaping tomorrow's leaders through innovative education, 
              cutting-edge research, and industry collaboration. Our alumni network spans across the globe, 
              making impactful contributions in various fields.
            </p>
          </motion.div>
        </div>
      </div>

      <div style={{ maxWidth: '80rem', margin: '0 auto', padding: '4rem 1rem' }}>
        {/* Stats Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(4, 1fr)', 
            gap: '1.5rem',
            marginBottom: '4rem'
          }}
        >
          {[
            { icon: Users, value: '50,000+', label: 'Alumni Worldwide', color: '#3b82f6' },
            { icon: Award, value: '60+', label: 'Years of Excellence', color: '#8b5cf6' },
            { icon: BookOpen, value: '25+', label: 'Academic Programs', color: '#10b981' },
            { icon: Building2, value: '100+', label: 'Research Labs', color: '#f59e0b' },
          ].map((stat, index) => (
            <div 
              key={index}
              style={{ 
                backgroundColor: 'white', 
                borderRadius: '1rem', 
                padding: '2rem',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                border: '1px solid #e5e7eb',
                textAlign: 'center'
              }}
            >
              <div style={{ 
                width: '60px', 
                height: '60px', 
                borderRadius: '50%', 
                backgroundColor: `${stat.color}15`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem'
              }}>
                <stat.icon style={{ width: '28px', height: '28px', color: stat.color }} />
              </div>
              <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#111827', marginBottom: '0.25rem' }}>
                {stat.value}
              </p>
              <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>{stat.label}</p>
            </div>
          ))}
        </motion.div>

        {/* About Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          style={{ 
            display: 'grid', 
            gridTemplateColumns: '1fr 1fr', 
            gap: '3rem',
            marginBottom: '4rem'
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#111827', marginBottom: '1.5rem' }}>
              About Our Institution
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: '#4b5563', lineHeight: '1.75' }}>
              <p>
                Established in 1960, the National Institute of Technology has been at the forefront of 
                technical education in India. Our institution is recognized globally for its academic 
                excellence, research contributions, and the quality of professionals it produces.
              </p>
              <p>
                With state-of-the-art facilities, world-class faculty, and a vibrant campus life, 
                we provide an environment that nurtures innovation, creativity, and leadership. 
                Our curriculum is designed to meet the evolving needs of industry while maintaining 
                strong theoretical foundations.
              </p>
              <p>
                Our alumni have gone on to become leaders in their respective fields, contributing 
                to major corporations, startups, research institutions, and government organizations 
                worldwide.
              </p>
            </div>
          </div>

          <div style={{ 
            backgroundColor: 'white', 
            borderRadius: '1rem', 
            padding: '2rem',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            border: '1px solid #e5e7eb'
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#111827', marginBottom: '1.5rem' }}>
              Contact Information
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '0.5rem', 
                  backgroundColor: '#ede9fe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <MapPin style={{ width: '20px', height: '20px', color: '#7c3aed' }} />
                </div>
                <div>
                  <p style={{ fontWeight: '500', color: '#111827', marginBottom: '0.25rem' }}>Address</p>
                  <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                    NH-44, Surathkal<br />
                    Mangalore - 575025<br />
                    Karnataka, India
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '0.5rem', 
                  backgroundColor: '#dbeafe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Phone style={{ width: '20px', height: '20px', color: '#3b82f6' }} />
                </div>
                <div>
                  <p style={{ fontWeight: '500', color: '#111827', marginBottom: '0.25rem' }}>Phone</p>
                  <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>+91-824-2474000</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '0.5rem', 
                  backgroundColor: '#dcfce7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Mail style={{ width: '20px', height: '20px', color: '#10b981' }} />
                </div>
                <div>
                  <p style={{ fontWeight: '500', color: '#111827', marginBottom: '0.25rem' }}>Email</p>
                  <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>info@nitk.edu.in</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '0.5rem', 
                  backgroundColor: '#fef3c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Globe style={{ width: '20px', height: '20px', color: '#f59e0b' }} />
                </div>
                <div>
                  <p style={{ fontWeight: '500', color: '#111827', marginBottom: '0.25rem' }}>Website</p>
                  <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>www.nitk.edu.in</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '0.5rem', 
                  backgroundColor: '#fce7f3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Clock style={{ width: '20px', height: '20px', color: '#ec4899' }} />
                </div>
                <div>
                  <p style={{ fontWeight: '500', color: '#111827', marginBottom: '0.25rem' }}>Office Hours</p>
                  <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Mon - Fri: 9:00 AM - 5:00 PM</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Departments Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          style={{ marginBottom: '4rem' }}
        >
          <h2 style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#111827', marginBottom: '1.5rem', textAlign: 'center' }}>
            Academic Departments
          </h2>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(3, 1fr)', 
            gap: '1rem'
          }}>
            {[
              'Computer Science & Engineering',
              'Mechanical Engineering',
              'Electrical & Electronics Engineering',
              'Civil Engineering',
              'Chemical Engineering',
              'Electronics & Communication',
              'Information Technology',
              'Metallurgical Engineering',
              'Mining Engineering',
              'Physics',
              'Chemistry',
              'Mathematics'
            ].map((dept, index) => (
              <div 
                key={index}
                style={{ 
                  backgroundColor: 'white', 
                  borderRadius: '0.75rem', 
                  padding: '1.25rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  border: '1px solid #e5e7eb',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                <div style={{ 
                  width: '10px', 
                  height: '10px', 
                  borderRadius: '50%', 
                  backgroundColor: '#3b82f6',
                  flexShrink: 0
                }} />
                <span style={{ color: '#374151', fontWeight: '500' }}>{dept}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* CTA Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          style={{ 
            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)', 
            borderRadius: '1.5rem', 
            padding: '3rem',
            textAlign: 'center',
            color: 'white'
          }}
        >
          <h2 style={{ fontSize: '1.75rem', fontWeight: 'bold', marginBottom: '1rem' }}>
            Join Our Alumni Network
          </h2>
          <p style={{ fontSize: '1.125rem', color: 'rgba(255,255,255,0.9)', marginBottom: '2rem', maxWidth: '32rem', margin: '0 auto 2rem' }}>
            Connect with fellow alumni, share your achievements, and stay updated with the latest from your alma mater.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <Link
              href="/register"
              style={{
                padding: '1rem 2rem',
                backgroundColor: 'white',
                color: '#3b82f6',
                fontWeight: '600',
                borderRadius: '0.75rem',
                textDecoration: 'none',
                transition: 'all 0.2s'
              }}
            >
              Register Now
            </Link>
            <Link
              href="/search"
              style={{
                padding: '1rem 2rem',
                backgroundColor: 'transparent',
                color: 'white',
                fontWeight: '600',
                borderRadius: '0.75rem',
                border: '2px solid rgba(255,255,255,0.5)',
                textDecoration: 'none',
                transition: 'all 0.2s'
              }}
            >
              Browse Directory
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
