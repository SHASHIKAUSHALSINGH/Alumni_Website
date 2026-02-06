"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  Users,
  Globe,
  Building2,
  Calendar,
  Heart,
  GraduationCap,
} from "lucide-react";
import { ImageWithFallback } from "@/components/figma/ImageWithFallback";
import { useEffect, useState } from "react";

const stats = [
  { icon: Users, label: "Alumni Connected", value: 500, suffix: "+" },
  { icon: Globe, label: "Countries", value: 20, suffix: "+" },
  { icon: Building2, label: "Companies", value: 50, suffix: "+" },
];

const featuredAlumni = [
  {
    id: 1,
    name: "Dr. Sarah Johnson",
    batch: "2010",
    role: "Chief Technology Officer",
    company: "TechCorp Inc.",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop"
  },
  {
    id: 2,
    name: "Michael Chen",
    batch: "2012",
    role: "Entrepreneur",
    company: "StartupHub",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop"
  },
  {
    id: 3,
    name: "Priya Sharma",
    batch: "2015",
    role: "Research Scientist",
    company: "NASA",
    image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop"
  },
];

const upcomingEvents = [
  { id: 1, title: "Annual Alumni Meet 2025", date: "Dec 15, 2025", location: "Main Campus" },
  { id: 2, title: "Career Networking Session", date: "Nov 25, 2025", location: "Virtual" },
];

function AnimatedCounter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const duration = 2000;
    const increment = value / (duration / 16);
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{count}{suffix}</span>;
}

export default function HomePage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Hero Section */}
      <section style={{ 
        position: 'relative', 
        height: '600px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        overflow: 'hidden' 
      }}>
        <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1603857365671-93cd96dc1df8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1080"
            alt="Campus"
            className="w-full h-full object-cover"
          />
          <div style={{ 
            position: 'absolute', 
            inset: 0, 
            background: 'linear-gradient(135deg, rgba(59,130,246,0.9), rgba(139,92,246,0.9))' 
          }} />
        </div>

        <motion.div
          style={{ 
            position: 'relative', 
            zIndex: 10, 
            textAlign: 'center', 
            color: 'white', 
            padding: '0 1rem', 
            maxWidth: '56rem', 
            margin: '0 auto' 
          }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 style={{ fontSize: '3rem', fontWeight: '600', marginBottom: '1.5rem' }}>
            Welcome to Our Alumni Network
          </h1>
          <p style={{ fontSize: '1.25rem', marginBottom: '2rem', color: 'rgba(255,255,255,0.9)' }}>
            Connecting generations of excellence. Join thousands of alumni making a difference worldwide.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/register">
              <button style={{
                padding: '0.875rem 2rem',
                backgroundColor: 'white',
                color: '#111827',
                fontSize: '1rem',
                fontWeight: '500',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}>
                Join the Network
              </button>
            </Link>
            <Link href="/search">
              <button style={{
                padding: '0.875rem 2rem',
                backgroundColor: 'transparent',
                color: 'white',
                fontSize: '1rem',
                fontWeight: '500',
                border: '2px solid white',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}>
                Explore Alumni
              </button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Stats Section */}
      <section style={{ backgroundColor: 'white', padding: '4rem 1rem' }}>
        <div style={{ maxWidth: '80rem', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2rem' }}>
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                style={{ textAlign: 'center' }}
              >
                <div style={{ 
                  display: 'inline-flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  width: '4rem', 
                  height: '4rem', 
                  backgroundColor: '#ede9fe',
                  borderRadius: '50%', 
                  marginBottom: '1rem' 
                }}>
                  <stat.icon style={{ width: '1.75rem', height: '1.75rem', color: '#7c3aed' }} />
                </div>
                <div style={{ fontSize: '2.25rem', fontWeight: '700', color: '#111827', marginBottom: '0.25rem' }}>
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </div>
                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Alumni Section */}
      <section style={{ backgroundColor: '#f9fafb', padding: '4rem 1rem' }}>
        <div style={{ maxWidth: '80rem', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>
              Featured Alumni
            </h2>
            <p style={{ color: '#6b7280' }}>
              Celebrating the achievements of our distinguished graduates
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            {featuredAlumni.map((alumni, index) => (
              <motion.div
                key={alumni.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                style={{ 
                  backgroundColor: 'white', 
                  borderRadius: '1rem', 
                  overflow: 'hidden',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  border: '1px solid #e5e7eb'
                }}
              >
                <div style={{ height: '280px', backgroundColor: '#f3f4f6', overflow: 'hidden' }}>
                  <ImageWithFallback
                    src={alumni.image}
                    alt={alumni.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div style={{ padding: '1.25rem' }}>
                  <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '0.25rem' }}>
                    {alumni.name}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                    Batch of {alumni.batch}
                  </p>
                  <p style={{ fontSize: '0.875rem', color: '#111827' }}>
                    {alumni.role}
                  </p>
                  <p style={{ fontSize: '0.875rem', color: '#3b82f6' }}>
                    {alumni.company}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* View All Achievements Button */}
          <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
            <Link href="/achievements">
              <button style={{
                padding: '0.75rem 2rem',
                backgroundColor: 'transparent',
                color: '#374151',
                fontSize: '0.875rem',
                fontWeight: '500',
                border: '1px solid #d1d5db',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}>
                View All Achievements
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Links Grid */}
      <section style={{ backgroundColor: '#f9fafb', padding: '2rem 1rem 4rem' }}>
        <div style={{ maxWidth: '80rem', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            {/* Upcoming Events Card */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem', 
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: '3rem', 
                height: '3rem', 
                backgroundColor: '#ede9fe',
                borderRadius: '0.75rem', 
                marginBottom: '1rem' 
              }}>
                <Calendar style={{ width: '1.5rem', height: '1.5rem', color: '#7c3aed' }} />
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
                Upcoming Events
              </h3>
              <div style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
                {upcomingEvents.map((event) => (
                  <div key={event.id} style={{ marginBottom: '0.75rem' }}>
                    <p style={{ fontSize: '0.875rem', fontWeight: '500', color: '#111827' }}>{event.title}</p>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280' }}>{event.date} • {event.location}</p>
                  </div>
                ))}
              </div>
              <Link href="/events">
                <button style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  backgroundColor: 'transparent',
                  color: '#374151',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  cursor: 'pointer'
                }}>
                  View All Events
                </button>
              </Link>
            </div>

            {/* Mentorship Program Card */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem', 
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: '3rem', 
                height: '3rem', 
                backgroundColor: '#ede9fe',
                borderRadius: '0.75rem', 
                marginBottom: '1rem' 
              }}>
                <Users style={{ width: '1.5rem', height: '1.5rem', color: '#7c3aed' }} />
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
                Mentorship Program
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                Connect with experienced alumni or mentor aspiring students. Share your knowledge and experience.
              </p>
              <Link href="/mentorship">
                <button style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  backgroundColor: 'transparent',
                  color: '#374151',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  cursor: 'pointer'
                }}>
                  Get Started
                </button>
              </Link>
            </div>

            {/* Support Your Alma Mater Card */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '1rem', 
              padding: '2rem', 
              textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: '3rem', 
                height: '3rem', 
                backgroundColor: '#fce7f3',
                borderRadius: '0.75rem', 
                marginBottom: '1rem' 
              }}>
                <Heart style={{ width: '1.5rem', height: '1.5rem', color: '#ec4899' }} />
              </div>
              <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#111827', marginBottom: '1rem' }}>
                Support Your Alma Mater
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                Your contributions help fund scholarships, infrastructure, and student programs.
              </p>
              <Link href="/donate">
                <button style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  backgroundColor: 'transparent',
                  color: '#374151',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.375rem',
                  cursor: 'pointer'
                }}>
                  Donate Now
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ 
        background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', 
        padding: '4rem 1rem', 
        color: 'white' 
      }}>
        <div style={{ maxWidth: '56rem', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '600', marginBottom: '1rem' }}>
            Not Yet Registered?
          </h2>
          <p style={{ fontSize: '1.125rem', marginBottom: '2rem', color: 'rgba(255,255,255,0.9)' }}>
            Join our growing network of alumni and stay connected with your college community.
          </p>
          <Link href="/register">
            <button style={{
              padding: '0.875rem 2rem',
              backgroundColor: 'white',
              color: '#111827',
              fontSize: '1rem',
              fontWeight: '500',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: 'pointer'
            }}>
              Register Now
            </button>
          </Link>
        </div>
      </section>
    </div>
  );
}
