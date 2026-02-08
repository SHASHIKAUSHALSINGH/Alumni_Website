"use client";

import { Menu, X, GraduationCap } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Alumni', path: '/search' },
    // { name: 'Events', path: '/events' },
    // { name: 'Achievements', path: '/achievements' },
    // { name: 'Mentorship', path: '/mentorship' },
    // { name: 'News', path: '/news' },
    // { name: 'Donate', path: '/donate' },
    { name: 'About Institution', path: '/institution' }
  ];

  const isActive = (path: string) => pathname === path;

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo */}
          <Link 
            href="/"
            className="flex items-center gap-2 no-underline"
          >
            <div className="p-2 rounded-lg" style={{ background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)' }}>
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-semibold text-gray-900">
              Alumni Network
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                href={item.path}
                className="no-underline"
                style={{
                  padding: '0.5rem 0.75rem',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: isActive(item.path) ? '#3b82f6' : '#374151',
                  borderBottom: isActive(item.path) ? '2px solid #3b82f6' : '2px solid transparent',
                  transition: 'all 0.2s'
                }}
              >
                {item.name}
              </Link>
            ))}
            <Link href="/register" className="ml-4 no-underline">
              <button 
                className="px-5 py-2 rounded-md text-sm font-medium border-none cursor-pointer transition-colors"
                style={{
                  backgroundColor: '#111827',
                  color: 'white'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#1f2937'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#111827'}
              >
                Join Now
              </button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 text-gray-700 bg-transparent border-none cursor-pointer"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="no-underline px-4 py-2 rounded-md text-sm font-medium"
                  style={{
                    color: isActive(item.path) ? '#3b82f6' : '#374151',
                    backgroundColor: isActive(item.path) ? '#eff6ff' : 'transparent'
                  }}
                >
                  {item.name}
                </Link>
              ))}
              <div className="px-4 mt-2">
                <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="no-underline">
                  <button 
                    className="w-full py-3 px-4 rounded-md text-sm font-medium border-none cursor-pointer"
                    style={{
                      backgroundColor: '#111827',
                      color: 'white'
                    }}
                  >
                    Join Now
                  </button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
