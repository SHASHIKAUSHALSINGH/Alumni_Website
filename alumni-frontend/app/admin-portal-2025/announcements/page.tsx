"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Image as ImageIcon, Loader2, Megaphone, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { AnnouncementItem, GalleryItem } from '@/types';

export default function AdminAnnouncementsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'ANNOUNCEMENTS' | 'GALLERY'>('ANNOUNCEMENTS');
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [annForm, setAnnForm] = useState({
    title: '',
    description: '',
    priority: 'NORMAL' as 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT',
  });
  const [galForm, setGalForm] = useState({
    title: '',
    caption: '',
    category: 'campus',
    imageUrl: '',
  });

  const loadAll = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [annRes, galRes] = await Promise.all([
        adminApi.getAdminAnnouncements(token),
        adminApi.getAdminGallery(token),
      ]);
      setAnnouncements((annRes?.data || []) as AnnouncementItem[]);
      setGallery((galRes?.data || []) as GalleryItem[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.createAnnouncement(
        { ...annForm, publicationStatus: 'PUBLISHED' },
        token
      );
      setAnnForm({ title: '', description: '', priority: 'NORMAL' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create announcement failed');
    }
  };

  const handleToggleAnnStatus = async (item: AnnouncementItem) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.updateAnnouncement(
        item._id,
        { publicationStatus: item.publicationStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' },
        token
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleCreateGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.createGalleryItem({ ...galForm, publicationStatus: 'PUBLISHED' }, token);
      setGalForm({ title: '', caption: '', category: 'campus', imageUrl: '' });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add gallery item');
    }
  };

  const handleDeleteGallery = async (id: string) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.deleteGalleryItem(id, token);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Announcements &amp; Campus Gallery</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Publish official notices and curate public campus gallery photos.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => setTab('ANNOUNCEMENTS')} style={{ padding: '0.5rem 1rem', borderRadius: '8px', background: tab === 'ANNOUNCEMENTS' ? '#3b82f6' : 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600 }}>
            Announcements ({announcements.length})
          </button>
          <button onClick={() => setTab('GALLERY')} style={{ padding: '0.5rem 1rem', borderRadius: '8px', background: tab === 'GALLERY' ? '#3b82f6' : 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 600 }}>
            Gallery ({gallery.length})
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
      ) : tab === 'ANNOUNCEMENTS' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
          <form onSubmit={(e) => void handleCreateAnnouncement(e)} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem', height: 'fit-content' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Megaphone style={{ width: '17px', height: '17px', color: '#fbbf24' }} /> New Announcement
            </h2>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <input required minLength={3} placeholder="Notice Title" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select value={annForm.priority} onChange={(e) => setAnnForm({ ...annForm, priority: e.target.value as 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="LOW">LOW</option>
                <option value="NORMAL">NORMAL</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>
              <textarea required minLength={5} rows={4} placeholder="Announcement text..." value={annForm.description} onChange={(e) => setAnnForm({ ...annForm, description: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <button type="submit" style={{ padding: '0.55rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                <Plus style={{ width: '16px', height: '16px' }} /> Publish Notice
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {announcements.map((item) => (
              <div key={item._id} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.73rem', color: '#fbbf24', fontWeight: 600 }}>{item.priority} • {item.publicationStatus}</div>
                  <h3 style={{ fontSize: '0.98rem', fontWeight: 700, margin: '0.2rem 0' }}>{item.title}</h3>
                  <p style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>{item.description}</p>
                </div>
                <button onClick={() => void handleToggleAnnStatus(item)} style={{ padding: '0.35rem 0.7rem', borderRadius: '8px', background: 'rgba(255,255,255,0.08)', border: 'none', color: 'white', fontSize: '0.76rem', cursor: 'pointer', flexShrink: 0 }}>
                  {item.publicationStatus === 'PUBLISHED' ? 'Set Draft' : 'Publish'}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
          <form onSubmit={(e) => void handleCreateGallery(e)} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.25rem', height: 'fit-content' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <ImageIcon style={{ width: '17px', height: '17px', color: '#34d399' }} /> Add Photo
            </h2>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <input required placeholder="Photo Title" value={galForm.title} onChange={(e) => setGalForm({ ...galForm, title: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input required type="url" placeholder="https://..." value={galForm.imageUrl} onChange={(e) => setGalForm({ ...galForm, imageUrl: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select value={galForm.category} onChange={(e) => setGalForm({ ...galForm, category: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="campus">Campus</option>
                <option value="academic">Academic</option>
                <option value="events">Events</option>
                <option value="student">Student</option>
                <option value="alumni">Alumni</option>
              </select>
              <input placeholder="Caption (optional)" value={galForm.caption} onChange={(e) => setGalForm({ ...galForm, caption: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <button type="submit" style={{ padding: '0.55rem', borderRadius: '8px', background: '#16a34a', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Add to Gallery</button>
            </div>
          </form>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {gallery.map((g) => (
              <div key={g._id} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '0.85rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.5rem' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#93c5fd', fontWeight: 600 }}>{g.category}</div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{g.title}</div>
                  {g.caption && <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>{g.caption}</div>}
                </div>
                <button onClick={() => void handleDeleteGallery(g._id)} style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', background: 'rgba(239,68,68,0.2)', border: 'none', color: '#fca5a5', fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', cursor: 'pointer' }}>
                  <Trash2 style={{ width: '13px', height: '13px' }} /> Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
