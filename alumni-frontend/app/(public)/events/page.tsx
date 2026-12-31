"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Loader2, MapPin, School, Users, Video } from 'lucide-react';
import { eventsApi, institutionApi } from '@/lib/api';
import type { AlumniEvent, Institution } from '@/types';

const EVENT_TYPE_LABELS: Record<string, string> = {
  ALUMNI_MEET: 'Alumni Meet',
  BATCH_REUNION: 'Batch Reunion',
  GUEST_LECTURE: 'Guest Lecture',
  TECHNICAL_WORKSHOP: 'Technical Workshop',
  PLACEMENT_DRIVE: 'Placement Drive',
  WEBINAR: 'Webinar',
  COLLEGE_CELEBRATION: 'College Celebration',
};

export default function EventsPage() {
  const [events, setEvents] = useState<AlumniEvent[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [scope, setScope] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [eventType, setEventType] = useState('');
  const [institution, setInstitution] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    institutionApi.list().then((r) => setInstitutions(r.data || [])).catch(() => {});
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await eventsApi.list({
        scope,
        eventType: eventType || undefined,
        institution: institution || undefined,
        limit: 24,
      });
      setEvents(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [scope, eventType, institution]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  return (
    <div className="min-h-screen bg-[#EBE7E2]">
      <section className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 py-14 px-4 text-center text-white">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">Alumni Events &amp; Reunions</h1>
          <p className="text-base sm:text-lg text-white/90">
            Campus meets, technical workshops, placement drives, and alumni guest lectures across both institutions.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {(['upcoming', 'past', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setScope(tab)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold capitalize cursor-pointer border ${
                  scope === tab
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {tab} Events
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Filter by event type"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
            >
              <option value="">All Event Types</option>
              {Object.entries(EVENT_TYPE_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by institution"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
            >
              <option value="">All Institutions</option>
              {institutions.map((inst) => (
                <option key={inst.slug} value={inst.slug}>
                  {inst.shortName || inst.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
            <p className="text-sm">Loading events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
            <Calendar className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-800 mb-1">No {scope} events scheduled</h2>
            <p className="text-sm text-slate-500">
              Check other tabs or revisit soon for upcoming alumni gatherings.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((ev) => {
              const instName =
                ev.institutionId && typeof ev.institutionId === 'object'
                  ? ev.institutionId.shortName || ev.institutionId.name
                  : 'Joint Dual-Campus Event';
              const isFull = ev.capacity ? ev.registeredCount >= ev.capacity : false;
              return (
                <Link
                  key={ev._id}
                  href={`/events/${ev.slug}`}
                  className="bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-lg transition-all p-6 flex flex-col justify-between no-underline group"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100">
                        {EVENT_TYPE_LABELS[ev.eventType] || ev.eventType}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          ev.registrationStatus === 'CANCELLED'
                            ? 'bg-red-50 text-red-700'
                            : isFull
                              ? 'bg-amber-50 text-amber-700'
                              : ev.registrationStatus === 'OPEN'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {ev.registrationStatus === 'CANCELLED'
                          ? 'Cancelled'
                          : isFull
                            ? 'Full'
                            : ev.registrationStatus}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-2">
                      {ev.title}
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-3 mb-4">{ev.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-medium text-slate-800">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>{new Date(ev.startDate).toLocaleString()}</span>
                    </div>
                    {ev.venue && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{ev.venue}</span>
                      </div>
                    )}
                    {ev.onlineMeetingInfo && (
                      <div className="flex items-center gap-1.5">
                        <Video className="w-3.5 h-3.5 text-slate-400" />
                        <span>Online / Hybrid</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="inline-flex items-center gap-1">
                        <School className="w-3.5 h-3.5" />
                        {instName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Users className="w-3.5 h-3.5" />
                        {ev.capacity ? `${ev.registeredCount}/${ev.capacity}` : `${ev.registeredCount} registered`}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
