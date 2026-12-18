"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Star, Trash2 } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Alumni } from '@/types';

export default function AdminFeaturedAlumniPage() {
  const router = useRouter();
  const [featured, setFeatured] = useState<Alumni[]>([]);
  const [candidates, setCandidates] = useState<Alumni[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAlumniDirectory(token, {
        approvalStatus: 'APPROVED',
        limit: 100,
      });
      const list = (res?.data || []) as Alumni[];
      setFeatured(
        list
          .filter((a) => a.isFeatured)
          .sort((a, b) => (a.featuredOrder ?? 999) - (b.featuredOrder ?? 999))
      );
      setCandidates(list.filter((a) => !a.isFeatured));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alumni');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleUpdate = async (id: string, isFeatured: boolean, featuredOrder: number) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.updateFeatured(id, { isFeatured, featuredOrder }, token);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update featured order');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1160px', margin: '0 auto', color: 'white' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Featured Alumni Curation</h1>
        <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
          Select and order approved alumni displayed prominently on the homepage.
        </p>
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
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
          <div style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Star style={{ width: '18px', height: '18px', color: '#fbbf24' }} /> Currently Featured ({featured.length})
            </h2>
            {featured.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No featured alumni selected yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {featured.map((item) => (
                  <div key={item._id} style={{ background: '#0f172a', borderRadius: '10px', padding: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{item.name}</div>
                      <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                        {item.department} • Batch {item.batch}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="number"
                        defaultValue={item.featuredOrder ?? 1}
                        onBlur={(e) => void handleUpdate(item._id, true, Number(e.target.value) || 1)}
                        style={{ width: '60px', padding: '0.3rem 0.45rem', borderRadius: '6px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.82rem' }}
                      />
                      <button
                        onClick={() => void handleUpdate(item._id, false, 999)}
                        style={{ padding: '0.35rem 0.55rem', borderRadius: '6px', background: 'rgba(239,68,68,0.2)', border: 'none', color: '#fca5a5', cursor: 'pointer' }}
                      >
                        <Trash2 style={{ width: '14px', height: '14px' }} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '1rem' }}>
              Approved Alumni Pool ({candidates.length})
            </h2>
            <div style={{ maxHeight: '460px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {candidates.map((item) => (
                <div key={item._id} style={{ background: '#0f172a', borderRadius: '10px', padding: '0.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      {item.role || 'Alumni'} {item.company ? `@ ${item.company}` : ''}
                    </div>
                  </div>
                  <button
                    onClick={() => void handleUpdate(item._id, true, featured.length + 1)}
                    style={{ padding: '0.35rem 0.75rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Feature
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
