"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { adminApi } from '@/lib/api';

interface EnquiryItem {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  category: string;
  subject: string;
  message: string;
  status: 'NEW' | 'READ' | 'RESOLVED';
  createdAt: string;
  institutionId?: {
    _id: string;
    name: string;
    shortName: string;
    slug: string;
  } | null;
}

export default function AdminEnquiriesPage() {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadEnquiries = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getEnquiries(token, {
        status: statusFilter || undefined,
        limit: 50,
      });
      setEnquiries(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load enquiries');
    } finally {
      setIsLoading(false);
    }
  }, [router, statusFilter]);

  useEffect(() => {
    void loadEnquiries();
  }, [loadEnquiries]);

  const handleStatusChange = async (
    id: string,
    nextStatus: 'NEW' | 'READ' | 'RESOLVED'
  ) => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }

    setUpdatingId(id);
    try {
      const res = await adminApi.updateEnquiryStatus(id, nextStatus, token);
      setEnquiries((prev) =>
        prev.map((item) => (item._id === id ? { ...item, status: res.data.status } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.75rem',
        }}
      >
        <div>
          <h1 style={{ color: 'white', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Contact Enquiries
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
            Review messages submitted via the public Contact Us page
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <select
            aria-label="Filter enquiries by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '0.5rem 0.875rem',
              borderRadius: '10px',
              background: 'rgba(30, 41, 59, 0.8)',
              border: '1px solid rgba(255,255,255,0.1)',
              color: '#e2e8f0',
              fontSize: '0.85rem',
            }}
          >
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="READ">Read</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <button
            type="button"
            onClick={() => void loadEnquiries()}
            style={{
              padding: '0.5rem 0.875rem',
              borderRadius: '10px',
              background: 'rgba(59, 130, 246, 0.15)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              color: '#60a5fa',
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <RefreshCw style={{ width: '14px', height: '14px' }} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#fca5a5',
            padding: '0.875rem 1rem',
            borderRadius: '12px',
            marginBottom: '1.25rem',
            fontSize: '0.875rem',
          }}
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#94a3b8' }}>
          <Loader2
            style={{
              width: '32px',
              height: '32px',
              color: '#60a5fa',
              margin: '0 auto 0.75rem',
              animation: 'spin 1s linear infinite',
            }}
          />
          <p>Loading enquiries...</p>
        </div>
      ) : enquiries.length === 0 ? (
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.5)',
            borderRadius: '14px',
            padding: '3rem 1.5rem',
            textAlign: 'center',
            border: '1px solid rgba(255,255,255,0.06)',
            color: '#94a3b8',
          }}
        >
          <MessageSquare style={{ width: '36px', height: '36px', margin: '0 auto 0.75rem', opacity: 0.6 }} />
          <p style={{ color: '#e2e8f0', fontWeight: 600 }}>No contact enquiries found</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {enquiries.map((enq) => (
            <div
              key={enq._id}
              style={{
                background: 'rgba(30, 41, 59, 0.5)',
                backdropFilter: 'blur(12px)',
                borderRadius: '14px',
                padding: '1.25rem 1.5rem',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  marginBottom: '0.75rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        padding: '0.15rem 0.55rem',
                        borderRadius: '999px',
                        background:
                          enq.status === 'RESOLVED'
                            ? 'rgba(16, 185, 129, 0.15)'
                            : enq.status === 'READ'
                              ? 'rgba(59, 130, 246, 0.15)'
                              : 'rgba(245, 158, 11, 0.18)',
                        color:
                          enq.status === 'RESOLVED'
                            ? '#34d399'
                            : enq.status === 'READ'
                              ? '#60a5fa'
                              : '#fbbf24',
                      }}
                    >
                      {enq.status}
                    </span>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        padding: '0.15rem 0.55rem',
                        borderRadius: '999px',
                        background: 'rgba(148, 163, 184, 0.15)',
                        color: '#cbd5e1',
                      }}
                    >
                      {enq.category.replace(/_/g, ' ')}
                    </span>
                    {enq.institutionId && (
                      <span
                        style={{
                          fontSize: '0.7rem',
                          padding: '0.15rem 0.55rem',
                          borderRadius: '999px',
                          background: 'rgba(99, 102, 241, 0.18)',
                          color: '#a5b4fc',
                        }}
                      >
                        {enq.institutionId.shortName || enq.institutionId.name}
                      </span>
                    )}
                  </div>
                  <h3 style={{ color: 'white', fontSize: '1.05rem', fontWeight: 600 }}>
                    {enq.subject}
                  </h3>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {enq.status !== 'READ' && enq.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      disabled={updatingId === enq._id}
                      onClick={() => void handleStatusChange(enq._id, 'READ')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '8px',
                        background: 'rgba(59, 130, 246, 0.15)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        color: '#93c5fd',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }}
                    >
                      Mark Read
                    </button>
                  )}
                  {enq.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      disabled={updatingId === enq._id}
                      onClick={() => void handleStatusChange(enq._id, 'RESOLVED')}
                      style={{
                        padding: '0.35rem 0.75rem',
                        borderRadius: '8px',
                        background: 'rgba(16, 185, 129, 0.15)',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        color: '#6ee7b7',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                      }}
                    >
                      <CheckCircle2 style={{ width: '13px', height: '13px' }} />
                      Resolve
                    </button>
                  )}
                </div>
              </div>

              <p
                style={{
                  color: '#cbd5e1',
                  fontSize: '0.875rem',
                  lineHeight: 1.6,
                  whiteSpace: 'pre-line',
                  marginBottom: '0.875rem',
                }}
              >
                {enq.message}
              </p>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '1.25rem',
                  fontSize: '0.78rem',
                  color: '#94a3b8',
                  borderTop: '1px solid rgba(255,255,255,0.06)',
                  paddingTop: '0.75rem',
                }}
              >
                <span style={{ color: '#e2e8f0', fontWeight: 500 }}>{enq.name}</span>
                <a
                  href={`mailto:${enq.email}`}
                  style={{ color: '#60a5fa', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <Mail style={{ width: '13px', height: '13px' }} />
                  {enq.email}
                </a>
                {enq.phone && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Phone style={{ width: '13px', height: '13px' }} />
                    {enq.phone}
                  </span>
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock style={{ width: '13px', height: '13px' }} />
                  {new Date(enq.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
