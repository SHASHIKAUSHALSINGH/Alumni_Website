"use client";

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Loader2, Plus, Users, XCircle } from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { AlumniEvent, Institution } from '@/types';

interface EventParticipant {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  graduationYear?: string;
  status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED';
}

const EVENT_TYPES = [
  'ALUMNI_MEET',
  'BATCH_REUNION',
  'GUEST_LECTURE',
  'TECHNICAL_WORKSHOP',
  'PLACEMENT_DRIVE',
  'WEBINAR',
  'COLLEGE_CELEBRATION',
];

export default function AdminEventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<AlumniEvent[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [participantsModal, setParticipantsModal] = useState<{
    event: AlumniEvent;
    list: EventParticipant[];
  } | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    eventType: 'ALUMNI_MEET',
    startDate: '',
    venue: '',
    capacity: '',
    institutionId: '',
  });

  const loadEvents = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/admin-portal-2025');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [evRes, instRes] = await Promise.all([
        adminApi.getAdminEvents(token),
        adminApi.getInstitutions(token),
      ]);
      setEvents((evRes?.data || []) as AlumniEvent[]);
      setInstitutions((instRes?.data || []) as Institution[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.createEvent(
        {
          title: form.title,
          description: form.description,
          eventType: form.eventType,
          startDate: form.startDate,
          venue: form.venue,
          capacity: form.capacity ? Number(form.capacity) : undefined,
          institutionId: form.institutionId || undefined,
          publicationStatus: 'PUBLISHED',
          registrationStatus: 'OPEN',
        },
        token
      );
      setCreateOpen(false);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event');
    }
  };

  const handleCancelEvent = async (id: string) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      await adminApi.cancelEvent(id, token);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel event failed');
    }
  };

  const openParticipants = async (ev: AlumniEvent) => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    try {
      const res = await adminApi.getEventParticipants(ev._id, token);
      setParticipantsModal({
        event: ev,
        list: (res?.data || []) as EventParticipant[],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load participants');
    }
  };

  const handleAttendance = async (regId: string, status: 'REGISTERED' | 'ATTENDED' | 'CANCELLED') => {
    const token = localStorage.getItem('adminToken');
    if (!token || !participantsModal) return;
    try {
      await adminApi.markEventAttendance(participantsModal.event._id, regId, status, token);
      setParticipantsModal((prev) =>
        prev
          ? {
              ...prev,
              list: prev.list.map((p) => (p._id === regId ? { ...p, status } : p)),
            }
          : null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Attendance update failed');
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1240px', margin: '0 auto', color: 'white' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 700, marginBottom: '0.25rem' }}>Events &amp; Attendance Management</h1>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Schedule alumni meets, manage seat capacity, and track participant attendance.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} style={{ padding: '0.55rem 1rem', borderRadius: '10px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, fontSize: '0.84rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
          <Plus style={{ width: '16px', height: '16px' }} /> Create Event
        </button>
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
      ) : events.length === 0 ? (
        <div style={{ background: 'rgba(30,41,59,0.5)', borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: '#94a3b8' }}>
          <Calendar style={{ width: '2rem', height: '2rem', margin: '0 auto 0.5rem' }} /> No events created yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {events.map((ev) => (
            <div key={ev._id} style={{ background: 'rgba(30,41,59,0.55)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#c4b5fd', fontWeight: 600 }}>
                  {ev.eventType} • {ev.registrationStatus} • {new Date(ev.startDate).toLocaleString()}
                </div>
                <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0.2rem 0' }}>{ev.title}</h2>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  {ev.venue || 'Online'} • Registered: {ev.registeredCount}{ev.capacity ? ` / ${ev.capacity}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button onClick={() => void openParticipants(ev)} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: 'rgba(59,130,246,0.2)', border: '1px solid rgba(59,130,246,0.35)', color: '#93c5fd', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                  <Users style={{ width: '14px', height: '14px' }} /> Participants
                </button>
                {ev.registrationStatus !== 'CANCELLED' && (
                  <button onClick={() => void handleCancelEvent(ev._id)} style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', background: '#dc2626', border: 'none', color: 'white', fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer' }}>
                    <XCircle style={{ width: '14px', height: '14px' }} /> Cancel Event
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {createOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <form onSubmit={(e) => void handleCreate(e)} style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '500px', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Create Event</h2>
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              <input required placeholder="Event Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <input required type="datetime-local" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input placeholder="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <input type="number" min={1} placeholder="Seat Capacity (blank for unlimited)" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
              <select value={form.institutionId} onChange={(e) => setForm({ ...form, institutionId: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }}>
                <option value="">All Institutions</option>
                {institutions.map((i) => <option key={i._id} value={i._id}>{i.shortName}</option>)}
              </select>
              <textarea required minLength={10} rows={3} placeholder="Event description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ padding: '0.55rem', borderRadius: '8px', background: '#0f172a', border: '1px solid rgba(255,255,255,0.12)', color: 'white' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" onClick={() => setCreateOpen(false)} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', fontWeight: 600, cursor: 'pointer' }}>Create</button>
            </div>
          </form>
        </div>
      )}

      {participantsModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '1rem' }}>
          <div style={{ background: '#1e293b', borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '640px', maxHeight: '85vh', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.12)' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
              Participants — {participantsModal.event.title} ({participantsModal.list.length})
            </h2>
            {participantsModal.list.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No participants registered yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {participantsModal.list.map((p) => (
                  <div key={p._id} style={{ background: '#0f172a', padding: '0.75rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{p.name}</div>
                      <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                        {p.email} {p.graduationYear ? `• Batch ${p.graduationYear}` : ''}
                      </div>
                    </div>
                    <select
                      value={p.status}
                      onChange={(e) => void handleAttendance(p._id, e.target.value as 'REGISTERED' | 'ATTENDED' | 'CANCELLED')}
                      style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', background: '#1e293b', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: '0.78rem' }}
                    >
                      <option value="REGISTERED">REGISTERED</option>
                      <option value="ATTENDED">ATTENDED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
            <div style={{ textAlign: 'right', marginTop: '1rem' }}>
              <button onClick={() => setParticipantsModal(null)} style={{ padding: '0.45rem 1rem', borderRadius: '8px', background: '#3b82f6', border: 'none', color: 'white', cursor: 'pointer' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
