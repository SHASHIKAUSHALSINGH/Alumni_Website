"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, CheckCircle2, Loader2, Search, Star, Trash2, X } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Alumni } from '@/types';
import AlumniAvatar, { resolveAlumniPhoto } from '@/components/admin/AlumniAvatar';

const POOL_PAGE_SIZE = 50;

export default function AdminFeaturedAlumniPage() {
  const router = useRouter();
  const [featured, setFeatured] = useState<Alumni[]>([]);
  const [candidates, setCandidates] = useState<Alumni[]>([]);
  const [candidateTotal, setCandidateTotal] = useState<number>(0);
  const [poolPage, setPoolPage] = useState<number>(1);
  const [poolPages, setPoolPages] = useState<number>(1);

  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');

  const [isLoadingFeatured, setIsLoadingFeatured] = useState(true);
  const [isLoadingPool, setIsLoadingPool] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPoolPage(1);
    }, 300);
    const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= featured.length) return;
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    const current = featured[index];
    const swapWith = featured[targetIndex];
    setError(null);
    setNotice(null);
    setBusyId(current._id);
    try {
      await Promise.all([
        adminApi.updateFeatured(current._id, { isFeatured: true, featuredOrder: targetIndex + 1 }, token),
        adminApi.updateFeatured(swapWith._id, { isFeatured: true, featuredOrder: index + 1 }, token),
      ]);
      await loadFeatured();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder featured alumni');
    } finally {
      setBusyId(null);
    }
  };

  return () => clearTimeout(timer);
  }, [searchInput]);

  const loadFeatured = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoadingFeatured(true);
    try {
      const res = await adminApi.getAlumniDirectory(token, {
        approvalStatus: 'APPROVED',
        visibilityStatus: 'PUBLISHED',
        isFeatured: 'true',
        sortBy: 'featuredOrder',
        sortOrder: 'asc',
        limit: 100,
      });
      const list = ((res?.data || []) as Alumni[])
        .filter((a) => Boolean(a.isFeatured))
        .sort((a, b) => (a.featuredOrder ?? 999) - (b.featuredOrder ?? 999));
      setFeatured(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load featured alumni');
    } finally {
      setIsLoadingFeatured(false);
    }
  }, [router]);

  const loadPool = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoadingPool(true);
    try {
      const res = await adminApi.getAlumniDirectory(token, {
        approvalStatus: 'APPROVED',
        visibilityStatus: 'PUBLISHED',
        isFeatured: 'false',
        q: debouncedQuery || undefined,
        sortBy: 'name',
        sortOrder: 'asc',
        page: poolPage,
        limit: POOL_PAGE_SIZE,
      });
      const rawList = (res?.data || []) as Alumni[];
      const list = rawList.filter((a) => !a.isFeatured);
      const pagination = res?.pagination as
        | { total?: number; pages?: number; page?: number }
        | undefined;
      setCandidates(list);
      setCandidateTotal(pagination?.total ?? list.length);
      setPoolPages(Math.max(1, pagination?.pages ?? 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alumni pool');
    } finally {
      setIsLoadingPool(false);
    }
  }, [router, debouncedQuery, poolPage]);

  useEffect(() => {
    void loadFeatured();
  }, [loadFeatured]);

  useEffect(() => {
    void loadPool();
  }, [loadPool]);

  const handleUpdate = async (
    item: Alumni,
    isFeatured: boolean,
    featuredOrder: number
  ) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    setError(null);
    setNotice(null);
    setBusyId(item._id);
    try {
      await adminApi.updateFeatured(
        item._id,
        { isFeatured, featuredOrder },
        token
      );
      setNotice(
        isFeatured
          ? `${item.name} is now featured on the homepage.`
          : `${item.name} was removed from featured alumni.`
      );
      await Promise.all([loadFeatured(), loadPool()]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update featured status'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= featured.length) return;
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    const current = featured[index];
    const swapWith = featured[targetIndex];
    setError(null);
    setNotice(null);
    setBusyId(current._id);
    try {
      await Promise.all([
        adminApi.updateFeatured(current._id, { isFeatured: true, featuredOrder: targetIndex + 1 }, token),
        adminApi.updateFeatured(swapWith._id, { isFeatured: true, featuredOrder: index + 1 }, token),
      ]);
      await loadFeatured();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder featured alumni');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1220px', margin: '0 auto', color: 'white' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>
          Featured Alumni Curation
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
          Search any approved alumnus and curate the order displayed prominently on the homepage.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            background: 'rgba(239,68,68,0.15)',
            border: '1px solid rgba(239,68,68,0.35)',
            color: '#fca5a5',
            padding: '0.8rem 1rem',
            borderRadius: '10px',
            marginBottom: '1rem',
            fontSize: '0.85rem',
          }}
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          style={{
            background: 'rgba(16,185,129,0.15)',
            border: '1px solid rgba(16,185,129,0.35)',
            color: '#6ee7b7',
            padding: '0.8rem 1rem',
            borderRadius: '10px',
            marginBottom: '1rem',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          <CheckCircle2 style={{ width: '16px', height: '16px' }} /> {notice}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        {/* Currently Featured */}
        <div
          style={{
            background: 'rgba(30,41,59,0.55)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '14px',
            padding: '1.25rem',
          }}
        >
          <h2
            style={{
              fontSize: '1.05rem',
              fontWeight: 600,
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <Star style={{ width: '18px', height: '18px', color: '#fbbf24' }} /> Currently
            Featured ({featured.length})
          </h2>

          {isLoadingFeatured ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <Loader2
                style={{
                  width: '1.6rem',
                  height: '1.6rem',
                  color: '#3b82f6',
                  margin: '0 auto',
                  animation: 'spin 1s linear infinite',
                }}
              />
            </div>
          ) : featured.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
              No featured alumni selected yet. Use the search panel to feature alumni.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {featured.map((item, idx) => {
                const isBusy = busyId === item._id;
                const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= featured.length) return;
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    const current = featured[index];
    const swapWith = featured[targetIndex];
    setError(null);
    setNotice(null);
    setBusyId(current._id);
    try {
      await Promise.all([
        adminApi.updateFeatured(current._id, { isFeatured: true, featuredOrder: targetIndex + 1 }, token),
        adminApi.updateFeatured(swapWith._id, { isFeatured: true, featuredOrder: index + 1 }, token),
      ]);
      await loadFeatured();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder featured alumni');
    } finally {
      setBusyId(null);
    }
  };

  return (
                  <div
                    key={item._id}
                    style={{
                      background: '#0f172a',
                      borderRadius: '10px',
                      padding: '0.75rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      opacity: isBusy ? 0.65 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                      <AlumniAvatar
                        src={resolveAlumniPhoto(item)}
                        name={item.name}
                        size="sm"
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                          {item.name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                          {item.department} • Batch {item.batch}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                      <span
                        title="Homepage display position"
                        style={{
                          minWidth: '28px',
                          textAlign: 'center',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          color: '#fbbf24',
                          background: 'rgba(251,191,36,0.12)',
                          border: '1px solid rgba(251,191,36,0.3)',
                          borderRadius: '6px',
                          padding: '0.22rem 0.4rem',
                        }}
                      >
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || idx === 0}
                        title="Move up"
                        aria-label={`Move ${item.name} up`}
                        onClick={() => void handleMove(idx, -1)}
                        style={{
                          padding: '0.32rem',
                          borderRadius: '6px',
                          background: 'rgba(255,255,255,0.08)',
                          border: 'none',
                          color: 'white',
                          cursor: isBusy || idx === 0 ? 'not-allowed' : 'pointer',
                          opacity: idx === 0 ? 0.35 : 1,
                        }}
                      >
                        <ArrowUp style={{ width: '13px', height: '13px' }} />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || idx === featured.length - 1}
                        title="Move down"
                        aria-label={`Move ${item.name} down`}
                        onClick={() => void handleMove(idx, 1)}
                        style={{
                          padding: '0.32rem',
                          borderRadius: '6px',
                          background: 'rgba(255,255,255,0.08)',
                          border: 'none',
                          color: 'white',
                          cursor: isBusy || idx === featured.length - 1 ? 'not-allowed' : 'pointer',
                          opacity: idx === featured.length - 1 ? 0.35 : 1,
                        }}
                      >
                        <ArrowDown style={{ width: '13px', height: '13px' }} />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        title="Remove from featured"
                        aria-label={`Remove ${item.name} from featured`}
                        onClick={() => void handleUpdate(item, false, 999)}
                        style={{
                          padding: '0.35rem 0.55rem',
                          borderRadius: '6px',
                          background: 'rgba(239,68,68,0.2)',
                          border: 'none',
                          color: '#fca5a5',
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <Trash2 style={{ width: '14px', height: '14px' }} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Approved Alumni Pool with Live Search */}
        <div
          style={{
            background: 'rgba(30,41,59,0.5)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '14px',
            padding: '1.25rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.85rem',
              flexWrap: 'wrap',
            }}
          >
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>
              Approved Alumni Pool ({candidateTotal})
            </h2>
          </div>

          {/* Search Input */}
          <div style={{ position: 'relative', marginBottom: '0.9rem' }}>
            <Search
              style={{
                position: 'absolute',
                left: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '15px',
                height: '15px',
                color: '#94a3b8',
              }}
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, batch, department, company, role, email..."
              aria-label="Search approved alumni"
              style={{
                width: '100%',
                padding: '0.55rem 2.2rem 0.55rem 2.2rem',
                borderRadius: '10px',
                background: '#0f172a',
                border: '1px solid rgba(255,255,255,0.14)',
                color: 'white',
                fontSize: '0.84rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput('')}
                style={{
                  position: 'absolute',
                  right: '0.6rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '0.15rem',
                }}
              >
                <X style={{ width: '14px', height: '14px' }} />
              </button>
            )}
          </div>

          {isLoadingPool ? (
            <div style={{ padding: '2.5rem', textAlign: 'center' }}>
              <Loader2
                style={{
                  width: '1.6rem',
                  height: '1.6rem',
                  color: '#3b82f6',
                  margin: '0 auto',
                  animation: 'spin 1s linear infinite',
                }}
              />
            </div>
          ) : candidates.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', padding: '1rem 0' }}>
              {debouncedQuery
                ? `No approved alumni found matching "${debouncedQuery}".`
                : 'All approved alumni are already featured.'}
            </p>
          ) : (
            <div
              style={{
                maxHeight: '500px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
              }}
            >
              {candidates.map((item) => {
                const isBusy = busyId === item._id;
                const roleLabel = item.currentDesignation || item.role || 'Alumni';
                const companyLabel = item.currentCompany || item.company;
                const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= featured.length) return;
    const token = localStorage.getItem('adminToken');
    if (!token) return;

    const current = featured[index];
    const swapWith = featured[targetIndex];
    setError(null);
    setNotice(null);
    setBusyId(current._id);
    try {
      await Promise.all([
        adminApi.updateFeatured(current._id, { isFeatured: true, featuredOrder: targetIndex + 1 }, token),
        adminApi.updateFeatured(swapWith._id, { isFeatured: true, featuredOrder: index + 1 }, token),
      ]);
      await loadFeatured();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder featured alumni');
    } finally {
      setBusyId(null);
    }
  };

  return (
                  <div
                    key={item._id}
                    style={{
                      background: '#0f172a',
                      borderRadius: '10px',
                      padding: '0.7rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      opacity: isBusy ? 0.65 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                      <AlumniAvatar
                        src={resolveAlumniPhoto(item)}
                        name={item.name}
                        size="sm"
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                          {item.name}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                          {item.department} • Batch {item.batch}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          {roleLabel} {companyLabel ? `@ ${companyLabel}` : ''}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void handleUpdate(item, true, featured.length + 1)
                      }
                      style={{
                        padding: '0.38rem 0.8rem',
                        borderRadius: '8px',
                        background: '#3b82f6',
                        border: 'none',
                        color: 'white',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        cursor: isBusy ? 'not-allowed' : 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      {isBusy ? 'Adding...' : 'Feature'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pool Pagination */}
          {poolPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '0.9rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid rgba(255,255,255,0.08)',
                fontSize: '0.78rem',
                color: '#94a3b8',
              }}
            >
              <span>
                Page {poolPage} of {poolPages}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  disabled={poolPage <= 1 || isLoadingPool}
                  onClick={() => setPoolPage((p) => Math.max(1, p - 1))}
                  style={{
                    padding: '0.3rem 0.7rem',
                    borderRadius: '6px',
                    background: 'rgba(255,255,255,0.08)',
                    border: 'none',
                    color: 'white',
                    cursor: poolPage <= 1 ? 'not-allowed' : 'pointer',
                    opacity: poolPage <= 1 ? 0.45 : 1,
                  }}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={poolPage >= poolPages || isLoadingPool}
                  onClick={() => setPoolPage((p) => Math.min(poolPages, p + 1))}
                  style={{
                    padding: '0.3rem 0.7rem',
                    borderRadius: '6px',
                    background: 'rgba(255,255,255,0.08)',
                    border: 'none',
                    color: 'white',
                    cursor: poolPage >= poolPages ? 'not-allowed' : 'pointer',
                    opacity: poolPage >= poolPages ? 0.45 : 1,
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
