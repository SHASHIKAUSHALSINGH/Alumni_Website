"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building2,
  Upload,
  BarChart3,
  Check,
  Loader2,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Institution } from '@/types';

interface DashboardStatsPayload {
  totalApplications: number;
  approvedAlumni: number;
  pendingApprovals: number;
  underReview: number;
  correctionRequests: number;
  rejectedApplications: number;
  publishedAlumni: number;
  incompleteProfiles: number;
  potentialDuplicates: number;
  unassignedInstitutions: number;
  monthlyRegistrations: Array<{ month: string; count: number }>;
  recentSubmissions: Array<{
    _id: string;
    name: string;
    email: string;
    batch: string;
    department: string;
    approvalStatus?: string;
    submittedAt?: string;
  }>;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStatsPayload | null>(null);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [selectedInstitution, setSelectedInstitution] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (instId: string) => {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/admin-portal-2025');
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const [dashRes, instRes] = await Promise.all([
          adminApi.getDashboardStats(token, instId || undefined),
          adminApi.getInstitutions(token),
        ]);
        if (dashRes?.data) {
          setStats(dashRes.data as DashboardStatsPayload);
        }
        if (Array.isArray(instRes?.data)) {
          setInstitutions(instRes.data as Institution[]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setIsLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    void loadDashboard(selectedInstitution);
  }, [loadDashboard, selectedInstitution]);

  const handleQuickApprove = async (id: string) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    setActionId(id);
    try {
      await adminApi.reviewAlumni(id, { toStatus: 'APPROVED' }, token);
      await loadDashboard(selectedInstitution);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed');
    } finally {
      setActionId(null);
    }
  };

  if (isLoading && !stats) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 style={{ width: '2.5rem', height: '2.5rem', color: '#3b82f6', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  const kpis = [
    { label: 'Total Applications', value: stats?.totalApplications ?? 0, color: '#60a5fa', icon: Users },
    { label: 'Published Alumni', value: stats?.publishedAlumni ?? 0, color: '#34d399', icon: Eye },
    { label: 'Pending Approvals', value: stats?.pendingApprovals ?? 0, color: '#fbbf24', icon: Clock },
    { label: 'Under Review', value: stats?.underReview ?? 0, color: '#a78bfa', icon: CheckCircle2 },
    { label: 'Correction Required', value: stats?.correctionRequests ?? 0, color: '#fb923c', icon: AlertTriangle },
    { label: 'Rejected', value: stats?.rejectedApplications ?? 0, color: '#f87171', icon: XCircle },
    { label: 'Incomplete Profiles', value: stats?.incompleteProfiles ?? 0, color: '#94a3b8', icon: AlertTriangle },
    { label: 'Potential Duplicates', value: stats?.potentialDuplicates ?? 0, color: '#f472b6', icon: Users },
  ];

  const maxMonthly = Math.max(1, ...(stats?.monthlyRegistrations?.map((m) => m.count) || [1]));

  return (
    <div style={{ padding: '2rem', maxWidth: '1320px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.25rem' }}>Admin Dashboard</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
            Institution-scoped overview of alumni applications, reviews, and data quality.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
          <select
            value={selectedInstitution}
            onChange={(e) => setSelectedInstitution(e.target.value)}
            style={{
              padding: '0.55rem 0.875rem',
              borderRadius: '10px',
              background: '#1e293b',
              border: '1px solid rgba(255,255,255,0.12)',
              color: 'white',
              fontSize: '0.85rem',
            }}
          >
            <option value="">All Accessible Institutions</option>
            {institutions.map((inst) => (
              <option key={inst._id} value={inst._id}>
                {inst.shortName || inst.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => void loadDashboard(selectedInstitution)}
            style={{
              padding: '0.55rem 0.9rem',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#e2e8f0',
              fontSize: '0.85rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              cursor: 'pointer',
            }}
          >
            <RefreshCw style={{ width: '15px', height: '15px' }} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: '0.85rem 1rem', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              style={{
                background: 'rgba(30, 41, 59, 0.55)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '14px',
                padding: '1.15rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <p style={{ color: '#94a3b8', fontSize: '0.78rem', marginBottom: '0.35rem' }}>{item.label}</p>
                <p style={{ fontSize: '1.65rem', fontWeight: 700, color: 'white' }}>{item.value}</p>
              </div>
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(15,23,42,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon style={{ width: '20px', height: '20px', color: item.color }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.875rem', marginBottom: '1.75rem' }}>
        <Link href="/admin-portal-2025/approvals" style={{ background: 'rgba(59,130,246,0.14)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '12px', padding: '1rem', color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Clock style={{ width: '20px', height: '20px', color: '#60a5fa' }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Review Approval Queue</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{stats?.pendingApprovals ?? 0} pending submissions</div>
          </div>
        </Link>
        <Link href="/admin-portal-2025/alumni" style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.28)', borderRadius: '12px', padding: '1rem', color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Users style={{ width: '20px', height: '20px', color: '#34d399' }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Manage Alumni Directory</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Search, edit, export, bulk actions</div>
          </div>
        </Link>
        <Link href="/admin-portal-2025/bulk-import" style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.28)', borderRadius: '12px', padding: '1rem', color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Upload style={{ width: '20px', height: '20px', color: '#a78bfa' }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Staged Bulk Import</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Preview duplicates &amp; commit</div>
          </div>
        </Link>
        <Link href="/admin-portal-2025/analytics" style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.28)', borderRadius: '12px', padding: '1rem', color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <BarChart3 style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Detailed Analytics</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Batches, sectors, employers</div>
          </div>
        </Link>
      </div>

      {/* Bottom Grid: Monthly Registrations + Recent Pending */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
          <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building2 style={{ width: '18px', height: '18px', color: '#60a5fa' }} />
            Monthly Registrations (Last 6 Months)
          </h2>
          {!stats?.monthlyRegistrations?.length ? (
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No recent registrations recorded.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {stats.monthlyRegistrations.map((row) => (
                <div key={row.month}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '0.25rem' }}>
                    <span>{row.month}</span>
                    <span style={{ fontWeight: 600 }}>{row.count}</span>
                  </div>
                  <div style={{ height: '8px', background: '#0f172a', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.round((row.count / maxMonthly) * 100)}%`, height: '100%', background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Recent Pending Submissions</h2>
            <Link href="/admin-portal-2025/approvals" style={{ fontSize: '0.8rem', color: '#60a5fa', textDecoration: 'none' }}>
              Open Full Queue
            </Link>
          </div>
          {!stats?.recentSubmissions?.length ? (
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>All caught up! No pending submissions right now.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {stats.recentSubmissions.map((item) => (
                <div
                  key={item._id}
                  style={{
                    background: 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: '10px',
                    padding: '0.75rem 0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: '0.88rem', fontWeight: 600, color: 'white', margin: 0 }}>{item.name}</p>
                    <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '0.15rem 0 0' }}>
                      {item.department} • Batch {item.batch}
                    </p>
                  </div>
                  <button
                    onClick={() => void handleQuickApprove(item._id)}
                    disabled={actionId === item._id}
                    style={{
                      padding: '0.4rem 0.75rem',
                      borderRadius: '8px',
                      background: '#16a34a',
                      border: 'none',
                      color: 'white',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <Check style={{ width: '14px', height: '14px' }} />
                    {actionId === item._id ? 'Saving...' : 'Approve'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
