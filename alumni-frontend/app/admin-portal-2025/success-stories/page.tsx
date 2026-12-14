"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, Check, Loader2, Plus, Star, X } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { Institution, SuccessStory } from '@/types';

const CATEGORIES = [
  'GOVERNMENT_JOB',
  'UPSC',
  'UPPSC',
  'SSC_JE',
  'PSU_SELECTION',
  'HIGHER_EDUCATION',
  'ENTREPRENEURSHIP',
  'CAREER_PROGRESSION',
  'AWARDS',
  'RESEARCH',
  'OTHER',
];

export default function AdminSuccessStoriesPage() {
  const router = useRouter();
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'GOVERNMENT_JOB',
    alumniName: '',
    alumniBatch: '',
    institutionId: '',
    isFeatured: false,
  });

  const loadStories = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [storiesRes, instRes] = await Promise.all([
        adminApi.getAdminStories(token, { approvalStatus: statusFilter || undefined }),
        adminApi.getInstitutions(token),
      ]);
      setStories((storiesRes?.data || []) as SuccessStory[]);
      setInstitutions((instRes?.data || []) as Institution[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stories');
    } finally {
      setIsLoading(false);
    }
  }, [router, statusFilter]);

  useEffect(() => {
    void loadStories();
  }, [loadStories]);

  const handleModerate = async (
    id: string,
    payload: { approvalStatus?: string; isFeatured?: boolean; publicationStatus?: string }
  ) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.moderateStory(id, payload, token);
      await loadStories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation failed');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.createStory(
        {
          ...form,
          institutionId: form.institutionId || undefined,
          publicationStatus: 'PUBLISHED',
        },
        token
      );
      setCreateOpen(false);
      setForm({
        title: '',
        description: '',
        category: 'GOVERNMENT_JOB',
        alumniName: '',
        alumniBatch: '',
        institutionId: '',
        isFeatured: false,
      });
      await loadStories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create story failed');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1240px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Success Stories Moderation</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Review community-submitted achievements and publish featured stories.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.12)', color: 'white', fontSize: '0.84rem' }}>
            <option value="">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="CORRECTION_REQUIRED">CORRECTION_REQUIRED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
          <button onClick={() => setCreateOpen(true)} style={{ padding: '0.5rem 1rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
            <Plus style={{ width: '16px', height: '16px' }} /> Publish Story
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
      ) : stories.length === 0 ? (
        <div style={{ background: 'rgba(30,41,59,0.5)', borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
          <Award style={{ width: '2rem', height: '2rem', margin: '0 auto 0.5rem' }} /> No success stories found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {stories.map((story) => (
            <div key={story._id} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div style={{ maxWidth: '680px' }}>
                <div style={{ fontSize: '0.75rem', color: '#93c5fd', fontWeight: 600 }}>
                  {story.category} • {story.approvalStatus} / {story.publicationStatus}
                </div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0.2rem 0' }}>{story.title}</h2>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  {story.alumniName} {story.alumniBatch ? `• Batch ${story.alumniBatch}` : ''}
                </div>
                <p style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '0.35rem' }}>{story.description}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button onClick={() => void handleModerate(story._id, { approvalStatus: 'APPROVED', publicationStatus: 'PUBLISHED' })} style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', background: '#16a34a', border: 'none', color: 'white', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                  <Check style={{ width: '14px', height: '14px' }} /> Approve
                </button>
                <button onClick={() => void handleModerate(story._id, { isFeatured: !story.isFeatured })} style={{ padding: '0.4rem 0.75rem', borderRadius: '8px', background: story.isFeatured ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.08)', border: 'none', color: story.isFeatured ? '#fbbf24' : 'white', fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Star style={{ width: '14px', height: '14px' }} /> {story.isFeatured ? 'Featured' : 'Feature'}
                </button>
                <button onClick={() => void handleModerate(story._id, { approvalStatus: 'REJECTED' })} style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', background: '#dc2626', border: 'none', color: 'white', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                  <X style={{ width: '14px', height: '14px' }} /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleCreate(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '500px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Publish Success Story</h2>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <input required minLength={5} placeholder="Story Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required placeholder="Alumni Name" value={form.alumniName} onChange={(e) => setForm({ ...form, alumniName: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Alumni Batch (optional)" value={form.alumniBatch} onChange={(e) => setForm({ ...form, alumniBatch: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={form.institutionId} onChange={(e) => setForm({ ...form, institutionId: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="">All Institutions</option>
                {institutions.map((i) => <option key={i._id} value={i._id}>{i.shortName}</option>)}
              </select>
              <textarea required minLength={20} rows={4} placeholder="Achievement story (min 20 characters)..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
                <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Feature on homepage
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Publish</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
