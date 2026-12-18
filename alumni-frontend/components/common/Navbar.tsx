"use client";

import { Menu, X, GraduationCap, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { t } from '@/lib/i18n';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const navItems = [
    { name: t('nav.home') || 'Home', path: '/' },
    { name: 'Directory', path: '/search' },
    { name: t('nav.institution') || 'Institutions', path: '/institution' },
    { name: 'Stories', path: '/success-stories' },
    { name: 'Opportunities', path: '/opportunities' },
    { name: 'Events', path: '/events' },
    { name: 'Mentorship', path: '/mentorship' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path) && path !== '/';
  };

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50 transition-all duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group no-underline">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform duration-200">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight text-gray-900">
                Alumni<span className="text-blue-600">Network</span>
              </span>
              <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100">
                Portal
              </span>
            </div>
            <span className="text-xs text-gray-500 font-normal hidden sm:block">
              Excellence Across Generations
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Menu */}
        <nav className="hidden md:flex items-center gap-1.5 text-sm font-medium text-gray-600 bg-gray-50/80 p-1.5 rounded-full border border-gray-200/70 shadow-sm">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.name}
                href={item.path}
                className={`px-4 py-1.5 rounded-full transition-all no-underline ${
                  active
                    ? 'bg-white text-blue-600 font-semibold shadow-sm'
                    : 'text-gray-600 hover:text-blue-600 hover:bg-white/60'
                }`}
              >
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Action Area: Log In + Join Now */}
        <div className="flex items-center gap-3">
          {/* <Link
            href="/admin-portal-2025/login"
            className="hidden sm:inline-block text-sm font-semibold text-gray-700 hover:text-blue-600 px-3 py-2 transition-colors no-underline"
          >
            Log In
          </Link> */}
          <Link
            href="/register"
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-full shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 transition-all duration-200 flex items-center gap-1.5 no-underline"
          >
            <span>{t('app.joinNow') || 'Join Now'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 text-gray-700 bg-transparent border-none cursor-pointer rounded-lg hover:bg-gray-100"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden py-4 px-4 border-t border-gray-200 bg-white/95 backdrop-blur-md">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`no-underline px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive(item.path)
                    ? 'bg-blue-50 text-blue-600 font-semibold'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {item.name}
              </Link>
            ))}
            <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 rounded-xl no-underline"
              >
                Contact Us
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-center py-2.5 rounded-xl text-sm font-semibold shadow no-underline flex items-center justify-center gap-2"
              >
                <span>{t('app.joinNow') || 'Join Now'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
