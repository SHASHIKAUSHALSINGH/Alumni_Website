"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileClock, Loader2, RefreshCw } from 'lucide-react';
import { adminApi } from '@/lib/api';

interface AuditLogEntry {
  _id: string;
  actorUsername?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  summary: string;
  createdAt: string;
}

export default function AdminActivityLogsPage() {
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getActivityLogs(token, {
        action: actionFilter || undefined,
        entityType: entityFilter || undefined,
        limit: 50,
      });
      setLogs((res?.data || []) as AuditLogEntry[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activity logs');
    } finally {
      setIsLoading(false);
    }
  }, [router, actionFilter, entityFilter]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <div style={{ padding: '2rem', maxWidth: '1240px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Audit Activity Logs</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Immutable trail of alumni approvals, edits, bulk imports, content moderation, and permission changes.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input
            placeholder="Filter action (e.g. ALUMNI_APPROVED)"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem' }}
          />
          <input
            placeholder="Filter entity (e.g. Alumni)"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem' }}
          />
          <button onClick={() => void loadLogs()} style={{ padding: '0.5rem 0.9rem', borderRadius: '8px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.83rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
            <RefreshCw style={{ width: '14px', height: '14px' }} /> Refresh
          </button>
        </div>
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
      ) : logs.length === 0 ? (
        <div style={{ background: 'rgba(30,41,59,0.5)', borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
          <FileClock style={{ width: '2rem', height: '2rem', margin: '0 auto 0.5rem' }} /> No audit logs matched your filter.
        </div>
      ) : (
        <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', textAlign: 'left', color: '#94a3b8' }}>
                <th style={{ padding: '0.75rem' }}>Timestamp</th>
                <th style={{ padding: '0.75rem' }}>Actor</th>
                <th style={{ padding: '0.75rem' }}>Action</th>
                <th style={{ padding: '0.75rem' }}>Entity</th>
                <th style={{ padding: '0.75rem' }}>Summary</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.7rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td style={{ padding: '0.7rem', fontWeight: 600 }}>
                    {log.actorUsername || 'System'} <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{log.actorRole || ''}</span>
                  </td>
                  <td style={{ padding: '0.7rem', color: '#93c5fd', fontWeight: 600 }}>{log.action}</td>
                  <td style={{ padding: '0.7rem', color: '#cbd5e1' }}>{log.entityType}</td>
                  <td style={{ padding: '0.7rem', color: '#e2e8f0' }}>{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
