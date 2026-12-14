"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Building2,
  GraduationCap,
  Loader2,
  MapPin,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Department, Institution } from '@/types';

interface AnalyticsPayload {
  summary: {
    totalApplications: number;
    approvedCount: number;
    rejectedCount: number;
    pendingCount: number;
    mentorshipAvailable: number;
    referralAvailable: number;
    claimedProfiles: number;
    unclaimedProfiles: number;
    incompleteProfiles: number;
    approvalRate: number;
    averageReviewTimeHours: number;
  };
  institutionDistribution: Array<{ name: string; count: number }>;
  departmentDistribution: Array<{ department: string; count: number }>;
  graduationYearDistribution: Array<{ batch: string; count: number }>;
  monthlyRegistrations: Array<{ month: string; count: number }>;
  employmentDistribution: Array<{ sector: string; count: number }>;
  topEmployers: Array<{ company: string; count: number }>;
  cityDistribution: Array<{ city: string; count: number }>;
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [institutionId, setInstitutionId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [batch, setBatch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [analyticsRes, instRes, deptRes] = await Promise.all([
        adminApi.getAnalytics(token, {
          institutionId: institutionId || undefined,
          departmentId: departmentId || undefined,
          batch: batch || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        }),
        adminApi.getInstitutions(token),
        adminApi.getDepartments(token, institutionId || undefined),
      ]);
      if (analyticsRes?.data) setData(analyticsRes.data as AnalyticsPayload);
      if (Array.isArray(instRes?.data)) setInstitutions(instRes.data as Institution[]);
      if (Array.isArray(deptRes?.data)) setDepartments(deptRes.data as Department[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
  }, [router, institutionId, departmentId, batch, fromDate, toDate]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const summary = data?.summary;
  const maxBatch = Math.max(1, ...(data?.graduationYearDistribution?.map((b) => b.count) || [1]));
  const maxDept = Math.max(1, ...(data?.departmentDistribution?.map((d) => d.count) || [1]));

  return (
    <div style={{ padding: '2rem', maxWidth: '1320px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Network Analytics</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
            Filterable institutional metrics, full graduation year distribution, employment sectors, employers, and cities.
          </p>
        </div>
        <button
          onClick={() => void loadAnalytics()}
          style={{
            padding: '0.55rem 0.95rem',
            borderRadius: '10px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: 'white',
            fontSize: '0.85rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            cursor: 'pointer',
          }}
        >
          <RefreshCw style={{ width: '15px', height: '15px' }} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1rem', marginBottom: '1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
        <select value={institutionId} onChange={(e) => { setInstitutionId(e.target.value); setDepartmentId(''); }} style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem' }}>
          <option value="">All Institutions</option>
          {institutions.map((i) => <option key={i._id} value={i._id}>{i.shortName || i.name}</option>)}
        </select>
        <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem' }}>
          <option value="">All Departments</option>
          {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
        <input type="text" placeholder="Batch Year (e.g. 2020)" value={batch} onChange={(e) => setBatch(e.target.value)} style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem' }} />
        <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem' }} />
        <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} style={{ padding: '0.55rem 0.75rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem' }} />
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: '0.85rem 1rem', borderRadius: '10px', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      {isLoading && !data ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <Loader2 style={{ width: '2.5rem', height: '2.5rem', color: '#3b82f6', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : data && summary ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Summary Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '0.9rem' }}>
            {[
              { label: 'Total Applications', value: summary.totalApplications, color: '#60a5fa' },
              { label: 'Approved Alumni', value: summary.approvedCount, color: '#34d399' },
              { label: 'Pending Review', value: summary.pendingCount, color: '#fbbf24' },
              { label: 'Rejected', value: summary.rejectedCount, color: '#f87171' },
              { label: 'Approval Rate', value: `${summary.approvalRate}%`, color: '#a78bfa' },
              { label: 'Avg Review Time', value: `${summary.averageReviewTimeHours}h`, color: '#38bdf8' },
              { label: 'Mentors Available', value: summary.mentorshipAvailable, color: '#2dd4bf' },
              { label: 'Referral Ready', value: summary.referralAvailable, color: '#f472b6' },
              { label: 'Incomplete Profiles', value: summary.incompleteProfiles, color: '#fb923c' },
            ].map((stat) => (
              <div key={stat.label} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '1rem' }}>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.3rem' }}>{stat.label}</div>
                <div style={{ fontSize: '1.45rem', fontWeight: 700, color: stat.color }}>{stat.value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
            {/* Full Graduation Year Distribution (Uncapped) */}
            <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <GraduationCap style={{ width: '18px', height: '18px', color: '#60a5fa' }} />
                All Graduation Years ({data.graduationYearDistribution.length})
              </h2>
              <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {data.graduationYearDistribution.map((item) => (
                  <div key={item.batch}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.2rem' }}>
                      <span>Batch {item.batch}</span>
                      <span style={{ fontWeight: 600 }}>{item.count}</span>
                    </div>
                    <div style={{ height: '7px', background: '#0f172a', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.round((item.count / maxBatch) * 100)}%`, height: '100%', background: '#3b82f6' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Department Distribution */}
            <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <BarChart3 style={{ width: '18px', height: '18px', color: '#a78bfa' }} />
                Department Distribution
              </h2>
              <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {data.departmentDistribution.map((item) => (
                  <div key={item.department}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.2rem' }}>
                      <span>{item.department}</span>
                      <span style={{ fontWeight: 600 }}>{item.count}</span>
                    </div>
                    <div style={{ height: '7px', background: '#0f172a', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.round((item.count / maxDept) * 100)}%`, height: '100%', background: '#8b5cf6' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Institutions & Sectors */}
            <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <TrendingUp style={{ width: '18px', height: '18px', color: '#34d399' }} />
                Institutions &amp; Employment Sectors
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.82rem' }}>
                <div>
                  <p style={{ color: '#94a3b8', marginBottom: '0.5rem', fontWeight: 600 }}>Institutions</p>
                  {data.institutionDistribution.map((item) => (
                    <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span>{item.name}</span>
                      <span style={{ fontWeight: 600 }}>{item.count}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p style={{ color: '#94a3b8', marginBottom: '0.5rem', fontWeight: 600 }}>Sectors</p>
                  {data.employmentDistribution.map((item) => (
                    <div key={item.sector} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span>{item.sector}</span>
                      <span style={{ fontWeight: 600 }}>{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Top Employers & Cities */}
            <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Building2 style={{ width: '18px', height: '18px', color: '#fbbf24' }} />
                Top Employers &amp; Cities
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.82rem' }}>
                <div>
                  <p style={{ color: '#94a3b8', marginBottom: '0.5rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Users style={{ width: '13px', height: '13px' }} /> Top Companies
                  </p>
                  {data.topEmployers.slice(0, 10).map((item) => (
                    <div key={item.company} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span>{item.company}</span>
                      <span style={{ fontWeight: 600 }}>{item.count}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p style={{ color: '#94a3b8', marginBottom: '0.5rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <MapPin style={{ width: '13px', height: '13px' }} /> Top Cities
                  </p>
                  {data.cityDistribution.slice(0, 10).map((item) => (
                    <div key={item.city} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span>{item.city}</span>
                      <span style={{ fontWeight: 600 }}>{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
