"use client";

import { useState, useEffect, useSyncExternalStore } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  Upload,
  BarChart3,
  Building2,
  Star,
  Award,
  Briefcase,
  Calendar,
  Megaphone,
  UserCheck,
  MessageSquare,
  UserCog,
  FileClock,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { t } from '@/lib/i18n';
import type { AdminRole } from '@/types';

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: AdminRole[];
}

const ALL_NAV_ITEMS: NavItem[] = [
  { label: t('admin.dashboard'), href: '/admin-portal-2025/dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR'] },
  { label: 'Alumni', href: '/admin-portal-2025/alumni', icon: Users, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { label: 'Approvals', href: '/admin-portal-2025/approvals', icon: CheckSquare, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { label: t('admin.bulkImport'), href: '/admin-portal-2025/bulk-import', icon: Upload, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { label: t('admin.analytics'), href: '/admin-portal-2025/analytics', icon: BarChart3, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { label: 'Institutions', href: '/admin-portal-2025/institutions', icon: Building2, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { label: 'Featured Alumni', href: '/admin-portal-2025/featured-alumni', icon: Star, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR'] },
  { label: 'Success Stories', href: '/admin-portal-2025/success-stories', icon: Award, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR'] },
  { label: 'Opportunities', href: '/admin-portal-2025/opportunities', icon: Briefcase, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR'] },
  { label: 'Events', href: '/admin-portal-2025/events', icon: Calendar, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR'] },
  { label: 'Announcements', href: '/admin-portal-2025/announcements', icon: Megaphone, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR'] },
  { label: 'Mentorship', href: '/admin-portal-2025/mentorship', icon: UserCheck, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { label: 'Enquiries', href: '/admin-portal-2025/enquiries', icon: MessageSquare, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { label: 'Admin Users', href: '/admin-portal-2025/admin-users', icon: UserCog, roles: ['SUPER_ADMIN'] },
  { label: 'Activity Logs', href: '/admin-portal-2025/activity-logs', icon: FileClock, roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { label: 'Settings', href: '/admin-portal-2025/settings', icon: Settings, roles: ['SUPER_ADMIN'] },
];

function getStoredAdminRole(): AdminRole {
  if (typeof window === 'undefined') return 'SUPER_ADMIN';
  try {
    const raw = localStorage.getItem('adminUser');
    if (!raw) return 'SUPER_ADMIN';
    const parsed = JSON.parse(raw) as { normalizedRole?: string; role?: string };
    const candidate = (parsed.normalizedRole || parsed.role || 'SUPER_ADMIN').toUpperCase();
    if (candidate === 'INSTITUTION_ADMIN' || candidate === 'CONTENT_EDITOR') {
      return candidate;
    }
    return 'SUPER_ADMIN';
  } catch {
    return 'SUPER_ADMIN';
  }
}

const subscribeAuthStore = () => () => {};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Check if we're on the login page
  const isLoginPage = pathname === '/admin-portal-2025';

  const isAuthenticated = useSyncExternalStore(
    subscribeAuthStore,
    () => (isLoginPage ? true : Boolean(localStorage.getItem('adminToken'))),
    () => null
  );

  const currentRole = useSyncExternalStore(
    subscribeAuthStore,
    getStoredAdminRole,
    () => 'SUPER_ADMIN' as AdminRole
  );

  const navItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(currentRole));

  useEffect(() => {
    if (!isLoginPage && !localStorage.getItem('adminToken')) {
      router.push('/admin-portal-2025');
    }
  }, [pathname, isLoginPage, router]);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    router.push('/admin-portal-2025');
  };

  // For login page, render children directly without sidebar
  if (isLoginPage) {
    return <>{children}</>;
  }

  // Loading state
  if (isAuthenticated === null) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#0f172a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '3px solid #1e293b',
          borderTop: '3px solid #3b82f6',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
        <style jsx global>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0f172a' }}>
      {/* Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 260 : 72 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100vh',
          background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
          borderRight: '1px solid #1e293b',
          zIndex: 40,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        className="hidden-mobile"
      >
        {/* Sidebar Header */}
        <div style={{
          padding: sidebarOpen ? '1.25rem 1.5rem' : '1.25rem 0.75rem',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: sidebarOpen ? 'space-between' : 'center',
          gap: '0.75rem',
          minHeight: '64px',
        }}>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}
            >
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Shield style={{ width: '18px', height: '18px', color: 'white' }} />
              </div>
              <div>
                <p style={{ color: 'white', fontSize: '0.9rem', fontWeight: '600', lineHeight: 1.2 }}>Admin Panel</p>
                <p style={{ color: '#64748b', fontSize: '0.7rem' }}>Alumni Network</p>
              </div>
            </motion.div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: 'none',
              borderRadius: '8px',
              padding: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
              transition: 'all 0.2s',
            }}
          >
            <ChevronRight style={{
              width: '18px',
              height: '18px',
              transform: sidebarOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.3s',
            }} />
          </button>
        </div>

        {/* Navigation Links */}
        <nav style={{ flex: 1, padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '3px', overflowY: 'auto' }}>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                onClick={() => router.push(item.href)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: sidebarOpen ? '0.65rem 0.85rem' : '0.65rem',
                  justifyContent: sidebarOpen ? 'flex-start' : 'center',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: isActive ? '600' : '400',
                  color: isActive ? 'white' : '#94a3b8',
                  background: isActive
                    ? 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.15))'
                    : 'transparent',
                  boxShadow: isActive ? 'inset 0 0 0 1px rgba(59,130,246,0.3)' : 'none',
                  transition: 'all 0.2s',
                  width: '100%',
                  textAlign: 'left',
                  position: 'relative',
                }}
              >
                {isActive && (
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '3px',
                    height: '60%',
                    borderRadius: '0 4px 4px 0',
                    background: 'linear-gradient(180deg, #3b82f6, #8b5cf6)',
                  }} />
                )}
                <Icon style={{ width: '20px', height: '20px', flexShrink: 0 }} />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div style={{
          padding: '1rem 0.75rem',
          borderTop: '1px solid rgba(255,255,255,0.06)',
        }}>
          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: sidebarOpen ? '0.65rem 0.85rem' : '0.65rem',
              justifyContent: sidebarOpen ? 'flex-start' : 'center',
              borderRadius: '10px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              color: '#ef4444',
              background: 'transparent',
              transition: 'all 0.2s',
              width: '100%',
              textAlign: 'left',
            }}
          >
            <LogOut style={{ width: '20px', height: '20px', flexShrink: 0 }} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </motion.aside>

      {/* Mobile Top Bar */}
      <div
        className="show-mobile"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '60px',
          background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
          borderBottom: '1px solid #1e293b',
          zIndex: 40,
          display: 'none',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Shield style={{ width: '16px', height: '16px', color: 'white' }} />
          </div>
          <span style={{ color: 'white', fontWeight: '600', fontSize: '0.9rem' }}>Admin Panel</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'white',
            cursor: 'pointer',
            padding: '4px',
          }}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              zIndex: 45,
            }}
            className="show-mobile"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: '280px',
              height: '100vh',
              background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              padding: '1.5rem 1rem',
            }}
            className="show-mobile"
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Shield style={{ width: '18px', height: '18px', color: 'white' }} />
                </div>
                <span style={{ color: 'white', fontWeight: '600' }}>Admin Panel</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                <X size={20} />
              </button>
            </div>

            <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', overflowY: 'auto' }}>
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    onClick={() => {
                      router.push(item.href);
                      setMobileMenuOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.75rem 1rem',
                      borderRadius: '10px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: isActive ? '600' : '400',
                      color: isActive ? 'white' : '#94a3b8',
                      background: isActive
                        ? 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(139,92,246,0.15))'
                        : 'transparent',
                      width: '100%',
                      textAlign: 'left',
                    }}
                  >
                    <Icon style={{ width: '20px', height: '20px' }} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              onClick={handleLogout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.9rem',
                color: '#ef4444',
                background: 'transparent',
                width: '100%',
                textAlign: 'left',
              }}
            >
              <LogOut style={{ width: '20px', height: '20px' }} />
              <span>Logout</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <motion.main
        initial={false}
        animate={{ marginLeft: sidebarOpen ? 260 : 72 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        style={{
          flex: 1,
          minHeight: '100vh',
          backgroundColor: '#0f172a',
        }}
        className="main-content"
      >
        {children}
      </motion.main>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .hidden-mobile {
          display: flex !important;
        }
        .show-mobile {
          display: none !important;
        }

        @media (max-width: 768px) {
          .hidden-mobile {
            display: none !important;
          }
          .show-mobile {
            display: flex !important;
          }
          .main-content {
            margin-left: 0 !important;
            padding-top: 60px;
          }
        }
      `}</style>
    </div>
  );
}
