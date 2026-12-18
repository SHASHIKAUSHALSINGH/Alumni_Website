"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Check, CheckCircle2, Clock, Loader2, X } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Alumni, ApprovalStatus } from '@/types';

const TABS: Array<{ key: ApprovalStatus; label: string }> = [
  { key: 'PENDING', label: 'Pending Review' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'CORRECTION_REQUIRED', label: 'Correction Required' },
  { key: 'REJECTED', label: 'Rejected' },
];

export default function AdminApprovalsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ApprovalStatus>('PENDING');
  const [rows, setRows] = useState<Alumni[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [reasonModal, setReasonModal] = useState<{
    alumni: Alumni;
    toStatus: 'CORRECTION_REQUIRED' | 'REJECTED';
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const loadQueue = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAlumniDirectory(token, {
        approvalStatus: activeTab,
        limit: 50,
      });
      setRows((res?.data || []) as Alumni[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load approval queue');
    } finally {
      setIsLoading(false);
    }
  }, [router, activeTab]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleTransition = async (
    item: Alumni,
    toStatus: ApprovalStatus,
    reason?: string
  ) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    setBusyId(item._id);
    setError(null);
    try {
      await adminApi.reviewAlumni(
        item._id,
        {
          toStatus,
          reason,
          expectedStatus: item.approvalStatus || activeTab,
        },
        token
      );
      setNotice(`${item.name} moved to ${toStatus}.`);
      setReasonModal(null);
      setReasonText('');
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review action failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1240px', margin: '0 auto', color: 'white' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>
          Alumni Approval Queue
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
          State-machine moderation with optimistic concurrency protection (`expectedStatus`), correction requests, and audit logs.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1.25rem' }}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '10px',
              border: activeTab === tab.key ? '1px solid #3b82f6' : '1px solid rgba(255,255,255,0.1)',
              background: activeTab === tab.key ? 'rgba(59,130,246,0.2)' : 'rgba(30,41,59,0.5)',
              color: activeTab === tab.key ? 'white' : '#94a3b8',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: '0.8rem 1rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem' }}>
          {error}
        </div>
      )}
      {notice && (
        <div style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.35)', color: '#6ee7b7', padding: '0.8rem 1rem', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <CheckCircle2 style={{ width: '16px', height: '16px' }} /> {notice}
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: '3rem', textAlign: 'center' }}>
          <Loader2 style={{ width: '2rem', height: '2rem', color: '#3b82f6', margin: '0 auto', animation: 'spin 1s linear infinite' }} />
        </div>
      ) : rows.length === 0 ? (
        <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
          No alumni submissions in <strong>{activeTab}</strong> state.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {rows.map((item) => {
            const instName = typeof item.institutionId === 'object' && item.institutionId ? item.institutionId.shortName : 'Unassigned Campus';
            return (
              <div
                key={item._id}
                style={{
                  background: 'rgba(30,41,59,0.55)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '14px',
                  padding: '1.15rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <div style={{ maxWidth: '640px' }}>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'white' }}>{item.name}</div>
                  <div style={{ fontSize: '0.83rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
                    {instName} • {item.department} • Batch {item.batch}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.2rem' }}>
                    {item.email} {item.phone ? `• ${item.phone}` : ''}
                    {item.company ? ` • ${item.role || 'Alumni'} at ${item.company}` : ''}
                  </div>
                  {(item.correctionReason || item.rejectionReason) && (
                    <div style={{ fontSize: '0.78rem', color: '#fbbf24', marginTop: '0.4rem' }}>
                      Reason: {item.correctionReason || item.rejectionReason}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {activeTab === 'PENDING' && (
                    <button
                      disabled={busyId === item._id}
                      onClick={() => void handleTransition(item, 'UNDER_REVIEW')}
                      style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.4)', color: '#ddd6fe', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                    >
                      <Clock style={{ width: '14px', height: '14px' }} /> Mark Under Review
                    </button>
                  )}
                  <button
                    disabled={busyId === item._id}
                    onClick={() => void handleTransition(item, 'APPROVED')}
                    style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: '#16a34a', border: 'none', color: 'white', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                  >
                    <Check style={{ width: '14px', height: '14px' }} /> Approve
                  </button>
                  <button
                    disabled={busyId === item._id}
                    onClick={() => { setReasonModal({ alumni: item, toStatus: 'CORRECTION_REQUIRED' }); setReasonText(''); }}
                    style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: 'rgba(245,158,11,0.2)', border: '1px solid rgba(245,158,11,0.4)', color: '#fcd34d', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                  >
                    <AlertTriangle style={{ width: '14px', height: '14px' }} /> Request Correction
                  </button>
                  {activeTab !== 'REJECTED' && (
                    <button
                      disabled={busyId === item._id}
                      onClick={() => { setReasonModal({ alumni: item, toStatus: 'REJECTED' }); setReasonText(''); }}
                      style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: '#dc2626', border: 'none', color: 'white', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}
                    >
                      <X style={{ width: '14px', height: '14px' }} /> Reject
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {reasonModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <div style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '460px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              {reasonModal.toStatus === 'CORRECTION_REQUIRED' ? 'Request Correction' : 'Reject Application'}
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginBottom: '0.85rem' }}>
              Provide a clear reason for {reasonModal.alumni.name}:
            </p>
            <textarea
              rows={3}
              required
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Enter reason (required)..."
              style={{ width: '100%', padding: '0.6rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.85rem', boxSizing: 'border-box' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button onClick={() => setReasonModal(null)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button
                disabled={!reasonText.trim() || busyId === reasonModal.alumni._id}
                onClick={() => void handleTransition(reasonModal.alumni, reasonModal.toStatus, reasonText.trim())}
                style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: !reasonText.trim() ? 'not-allowed' : 'pointer' }}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
