"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Flag, Loader2, UserCheck } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { MentorshipRequestItem } from '@/types';

const STATUSES: Array<MentorshipRequestItem['status']> = [
  'PENDING',
  'ACCEPTED',
  'DECLINED',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
];

export default function AdminMentorshipPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<MentorshipRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAdminMentorshipRequests(
        token,
        statusFilter || undefined
      );
      setRequests((res?.data || []) as MentorshipRequestItem[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load mentorship requests');
    } finally {
      setIsLoading(false);
    }
  }, [router, statusFilter]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleStatusChange = async (
    id: string,
    status: string,
    isReportedAbuse?: boolean
  ) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.updateMentorshipRequestStatus(
        id,
        { status, isReportedAbuse },
        token
      );
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1240px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Mentorship Monitoring</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Review mentor connections, resolve abuse reports, and manage active request statuses.</p>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem' }}>
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: '0.8rem 1rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center' }}>
          <Loader2 style={{ width: '2rem', height: '2rem', color: '#3b82f6', margin: '0 auto', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : requests.length === 0 ? (
        <div style={{ background: 'rgba(30,41,59,0.5)', borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
          <UserCheck style={{ width: '2rem', height: '2rem', margin: '0 auto 0.5rem' }} /> No mentorship requests found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {requests.map((reqItem) => {
            const mentorName =
              typeof reqItem.mentorAlumniId === 'object' && reqItem.mentorAlumniId
                ? reqItem.mentorAlumniId.name
                : 'Mentor';
            return (
              <div key={reqItem._id} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                <div style={{ maxWidth: '680px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#93c5fd', fontWeight: 600 }}>
                    {reqItem.topic} • Requested by {reqItem.requesterType} • Status: {reqItem.status}
                    {reqItem.isReportedAbuse && (
                      <span style={{ color: '#f87171', marginLeft: '0.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                        <Flag style={{ width: '12px', height: '12px' }} /> ABUSE REPORTED
                      </span>
                    )}
                  </div>
                  <h2 style={{ fontSize: '1.02rem', fontWeight: 700, margin: '0.2rem 0' }}>
                    {reqItem.requesterName} ({reqItem.requesterEmail}) → {mentorName}
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#cbd5e1', marginTop: '0.25rem' }}>{reqItem.message}</p>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <select
                    value={reqItem.status}
                    onChange={(e) => void handleStatusChange(reqItem._id, e.target.value)}
                    style={{ padding: '0.4rem 0.65rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.8rem' }}
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button
                    onClick={() =>
                      void handleStatusChange(
                        reqItem._id,
                        reqItem.status,
                        !reqItem.isReportedAbuse
                      )
                    }
                    style={{ padding: '0.4rem 0.7rem', borderRadius: '8px', background: reqItem.isReportedAbuse ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.08)', border: 'none', color: reqItem.isReportedAbuse ? '#fca5a5' : '#cbd5e1', fontSize: '0.76rem', cursor: 'pointer' }}
                  >
                    {reqItem.isReportedAbuse ? 'Clear Flag' : 'Flag Abuse'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
