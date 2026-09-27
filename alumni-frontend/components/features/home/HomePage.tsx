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
  ArrowRight,
  TrendingUp,
  Linkedin,
} from "lucide-react";
import { ImageWithFallback } from "@/components/common/ImageWithFallback";
import AlumniCard from "@/components/common/AlumniCard";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";

const featuredAlumni = [
  {
    id: "6ab9703a4450a4fc5c688cb6",
    name: "Shubham Chaurasiya",
    batch: "2020",
    department: "Civil Engineering",
    capColor: "text-blue-600",
    deptBadgeClass: "bg-blue-50 text-blue-600 border-blue-100",
    role: "Management Trainee (Civil)",
    company: "Central Coalfields Limited",
    location: "Ranchi, Jharkhand",
    image: "/images/alumni/shubham-chaurasiya.jpg",
    fallbackImage: "https://res.cloudinary.com/dy9s8yvhx/image/upload/v1790537786/alumni_profiles/alumni_9455156966.jpg",
    objectPosition: "object-[center_28%]",
    linkedin: "",
    profileUrl: "/search?q=Shubham+Chaurasiya"
  },
  {
    id: "6ab92c44f99ac39aea1ef968",
    name: "Shashi Kaushal Singh",
    batch: "2022",
    department: "Civil Engineering",
    capColor: "text-indigo-600",
    deptBadgeClass: "bg-emerald-50 text-emerald-700 border-emerald-100",
    role: "Software Developer Engineer",
    company: "DeHaat",
    location: "Gurugram, India",
    image: "/images/alumni/shashi-kaushal-singh.jpg",
    fallbackImage: "https://res.cloudinary.com/dy9s8yvhx/image/upload/v1790537786/alumni_profiles/alumni_9118754203.jpg",
    objectPosition: "object-[center_12%]",
    linkedin: "",
    profileUrl: "/search?q=Shashi+Kaushal+Singh"
  },
  {
    id: "6ab9703e4450a4fc5c688cbf",
    name: "Vikas Kumar Mishra",
    batch: "2006",
    department: "Mechanical Engineering",
    capColor: "text-purple-600",
    deptBadgeClass: "bg-purple-50 text-purple-600 border-purple-100",
    role: "Business / Entrepreneur",
    company: "Business Owner • Gurgaon",
    location: "Gurgaon",
    image: "/images/alumni/vikas-kumar-mishra.jpg",
    fallbackImage: "https://res.cloudinary.com/dy9s8yvhx/image/upload/v1790537789/alumni_profiles/alumni_9999205663.jpg",
    objectPosition: "object-[center_12%]",
    linkedin: "",
    profileUrl: "/search?q=Vikas+Kumar+Mishra"
  },
];

const upcomingEvents = [
  { id: 1, title: "Annual Alumni Meet 2025", date: "Dec 15, 2025", location: "Main Campus" },
  { id: 2, title: "Career Networking Session", date: "Nov 25, 2025", location: "Virtual" },
];

function AnimatedCounter({ value }: { value: number }) {
  const [count, setCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    if (!hasStarted) return;
    const duration = 1600;
    const startTime = performance.now();
    let animationFrameId: number;

    function updateCounter(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic formula
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentCount = Math.floor(easeOut * value);
      setCount(currentCount);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(updateCounter);
      } else {
        setCount(value);
      }
    }

    animationFrameId = requestAnimationFrame(updateCounter);
    return () => cancelAnimationFrame(animationFrameId);
  }, [hasStarted, value]);

  return (
    <motion.span
      onViewportEnter={() => setHasStarted(true)}
      viewport={{ once: true, amount: 0.3 }}
    >
      {count}
    </motion.span>
  );
}

export default function HomePage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* BEGIN: HeroSection */}
      <section className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full" data-purpose="hero-banner">
        <div className="relative rounded-3xl overflow-hidden min-h-[580px] lg:min-h-[620px] flex items-end shadow-2xl p-6 sm:p-10 lg:p-14">
          {/* Background Image */}
          <img
            src="/images/hero-alumni.jpg"
            alt="Inspiring leadership and alumni network"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {/* Vibrant modern gradient overlay in green/emerald tones inspired by Execora style */}
          <div className="absolute inset-0 bg-gradient-to-tr from-[#0a3818]/95 via-[#1b7a2b]/75 to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

          {/* Content Container */}
          <motion.div
            className="relative z-10 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-8"
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            {/* Left Column: Headline, Subtitle, and Primary CTA */}
            <div className="max-w-2xl text-left">
              {/* Official Global Network Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/20 text-xs font-semibold text-white mb-5 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Official Global Alumni Network</span>
              </div>

              {/* Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight mb-4">
                Connecting Alumni.<br className="hidden sm:inline" /> Sustaining Excellence.
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-emerald-50/90 max-w-xl mb-8 leading-relaxed font-normal">
                We help graduates connect, mentor emerging talents, and scale institutional impact with confidence across global engineering, technology, and public sectors.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/register"
                  className="bg-white hover:bg-gray-100 text-gray-900 font-semibold px-7 py-3.5 rounded-full inline-flex items-center gap-2.5 shadow-lg transition-transform hover:scale-105 active:scale-95 text-sm sm:text-base no-underline"
                >
                  <span>Join Us</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/search"
                  className="bg-white/15 hover:bg-white/25 text-white backdrop-blur-md border border-white/20 font-medium px-6 py-3.5 rounded-full inline-flex items-center gap-2 transition-all hover:scale-105 text-sm sm:text-base no-underline"
                >
                  <Users className="w-4 h-4" />
                  <span>Search Alumni</span>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
      {/* END: HeroSection */}

      {/* BEGIN: StatsSection (Data Summary) */}
      <section className="relative py-12 lg:py-16 bg-gradient-to-b from-white via-slate-50/60 to-white border-b border-gray-100 overflow-hidden" data-purpose="stats-counter">
        {/* Subtle ambient decorative glow elements */}
        <div className="absolute -top-24 left-1/4 w-96 h-96 bg-blue-100/40 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute -bottom-24 right-1/4 w-96 h-96 bg-purple-100/30 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* Stat Card 1 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              viewport={{ once: true }}
              className="group relative bg-white/80 backdrop-blur-md rounded-2xl p-7 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-blue-500/10 hover:-translate-y-1.5 hover:border-blue-300 transition-all duration-300 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center text-xl shadow-md shadow-blue-500/25 group-hover:scale-110 group-hover:rotate-2 transition-transform duration-300">
                  <Users className="w-6 h-6" />
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  <TrendingUp className="w-3 h-3 text-emerald-600" />
                  <span>+15% YoY</span>
                </span>
              </div>
              <div>
                <div className="flex items-baseline gap-1 mb-1.5">
                  <span className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tight">
                    <AnimatedCounter value={500} />
                  </span>
                  <span className="text-3xl sm:text-4xl font-extrabold text-blue-600">+</span>
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">Alumni Connected</h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Active professionals engaging across cohorts, chapters, and mentoring circles.
                </p>
              </div>
              {/* Card bottom progress accent line */}
              <div className="mt-6 w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full w-4/5 group-hover:w-full transition-all duration-700" />
              </div>
            </motion.div>

            {/* Stat Card 2 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              viewport={{ once: true }}
              className="group relative bg-white/80 backdrop-blur-md rounded-2xl p-7 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-purple-500/10 hover:-translate-y-1.5 hover:border-purple-300 transition-all duration-300 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center text-xl shadow-md shadow-purple-500/25 group-hover:scale-110 group-hover:rotate-2 transition-transform duration-300">
                  <Globe className="w-6 h-6" />
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200/60">
                  <Globe className="w-3 h-3 text-purple-600" />
                  <span>Global Reach</span>
                </span>
              </div>
              <div>
                <div className="flex items-baseline gap-1 mb-1.5">
                  <span className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tight">
                    <AnimatedCounter value={20} />
                  </span>
                  <span className="text-3xl sm:text-4xl font-extrabold text-purple-600">+</span>
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">Countries</h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Represented in major international tech hubs, institutions, and innovation centers.
                </p>
              </div>
              {/* Card bottom progress accent line */}
              <div className="mt-6 w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full w-3/4 group-hover:w-full transition-all duration-700" />
              </div>
            </motion.div>

            {/* Stat Card 3 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              viewport={{ once: true }}
              className="group relative bg-white/80 backdrop-blur-md rounded-2xl p-7 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-cyan-500/10 hover:-translate-y-1.5 hover:border-cyan-300 transition-all duration-300 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-700 via-indigo-600 to-cyan-600 text-white flex items-center justify-center text-xl shadow-md shadow-cyan-500/20 group-hover:scale-110 group-hover:rotate-2 transition-transform duration-300">
                  <Building2 className="w-6 h-6" />
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-800 border border-cyan-200/60">
                  <Building2 className="w-3 h-3 text-cyan-700" />
                  <span>Top Tier Firms</span>
                </span>
              </div>
              <div>
                <div className="flex items-baseline gap-1 mb-1.5">
                  <span className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tight">
                    <AnimatedCounter value={50} />
                  </span>
                  <span className="text-3xl sm:text-4xl font-extrabold text-indigo-600">+</span>
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">Companies &amp; Partners</h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Graduates driving leadership at Fortune 500 enterprises, unicorns, and research labs.
                </p>
              </div>
              {/* Card bottom progress accent line */}
              <div className="mt-6 w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full w-2/3 group-hover:w-full transition-all duration-700" />
              </div>
            </motion.div>
          </div>
        </div>
      </section>
      {/* END: StatsSection */}

      {/* BEGIN: FeaturedAlumniSection */}
      <section className="py-20 bg-gray-50/50" data-purpose="featured-alumni">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight sm:text-4xl mb-3">
              Featured Alumni
            </h2>
            <p className="text-gray-500 text-base">
              Celebrating the achievements of our distinguished graduates
            </p>
          </div>

          {/* Alumni Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {featuredAlumni.map((alumni, index) => (
              <AlumniCard key={alumni.id} alumni={alumni} index={index} />
            ))}
          </div>

          {/* View All Button */}
          <div className="text-center">
            <Link
              href="/institution"
              className="inline-block bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 text-sm font-semibold px-6 py-2.5 rounded-lg shadow-sm transition-colors no-underline"
            >
              View All Achievements
            </Link>
          </div>
        </div>
      </section>
      {/* END: FeaturedAlumniSection */}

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
                {t('home.events.title')}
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
                  {t('home.events.viewAll')}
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
                {t('home.mentorship.title')}
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                {t('home.mentorship.description')}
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
                  {t('home.mentorship.getStarted')}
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
                {t('home.donate.title')}
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                {t('home.donate.description')}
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
                  {t('home.donate.donateNow')}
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
            {t('home.cta.notRegistered')}
          </h2>
          <p style={{ fontSize: '1.125rem', marginBottom: '2rem', color: 'rgba(255,255,255,0.9)' }}>
            {t('home.cta.notRegisteredSubtitle')}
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
              {t('home.cta.registerNow')}
            </button>
          </Link>
        </div>
      </section>
    </div>
  );
}
