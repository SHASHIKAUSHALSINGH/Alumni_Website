"use client";

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar, CheckCircle2, MapPin, School, Users, Video } from 'lucide-react';
import { eventsApi } from '@/lib/api';
import type { AlumniEvent } from '@/types';

export default function EventDetailClient({ initialEvent }: { initialEvent: AlumniEvent }) {
  const [event, setEvent] = useState<AlumniEvent>(initialEvent);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [batch, setBatch] = useState('');
  const [department, setDepartment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string; token?: string } | null>(null);

  const [cancelEmail, setCancelEmail] = useState('');
  const [cancelToken, setCancelToken] = useState('');
  const [cancelMsg, setCancelMsg] = useState<string | null>(null);

  const instName =
    event.institutionId && typeof event.institutionId === 'object'
      ? event.institutionId.name
      : 'Joint Dual-Campus Event';

  const isFull = event.capacity ? event.registeredCount >= event.capacity : false;
  const canRegister = event.registrationStatus === 'OPEN' && !isFull;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await eventsApi.register(event.slug, {
        name,
        email,
        phone: phone || undefined,
        batch: batch || undefined,
        department: department || undefined,
      });
      setEvent((prev) => ({
        ...prev,
        registeredCount: res.data?.registeredCount ?? prev.registeredCount + 1,
      }));
      setMsg({
        type: 'ok',
        text: 'Registration confirmed! Save your cancellation token below if you need to cancel later.',
        token: res.data?.cancellationToken,
      });
      setName('');
      setEmail('');
      setPhone('');
      setBatch('');
      setDepartment('');
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Registration failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCancelMsg(null);
    try {
      await eventsApi.cancelRegistration(event.slug, {
        email: cancelEmail,
        cancellationToken: cancelToken,
      });
      setEvent((prev) => ({
        ...prev,
        registeredCount: Math.max(0, prev.registeredCount - 1),
      }));
      setCancelMsg('Your registration has been cancelled.');
      setCancelEmail('');
      setCancelToken('');
    } catch (err) {
      setCancelMsg(err instanceof Error ? err.message : 'Unable to cancel registration');
    }
  };

  return (
    <div className="min-h-screen bg-[#EBE7E2] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 mb-6 no-underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Events</span>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100 mb-3">
              {event.eventType.replace(/_/g, ' ')}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4">{event.title}</h1>

            <div className="space-y-2 text-sm text-slate-600 pb-6 mb-6 border-b border-slate-100">
              <div className="flex items-center gap-2 font-medium text-slate-900">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>
                  {new Date(event.startDate).toLocaleString()}
                  {event.endDate ? ` – ${new Date(event.endDate).toLocaleString()}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <School className="w-4 h-4 text-blue-600" />
                <span>{instName}</span>
              </div>
              {event.venue && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span>{event.venue}</span>
                </div>
              )}
              {event.onlineMeetingInfo && (
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-slate-400" />
                  <span>{event.onlineMeetingInfo}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-400" />
                <span>
                  {event.capacity
                    ? `${event.registeredCount} of ${event.capacity} seats filled`
                    : `${event.registeredCount} participants registered`}
                </span>
              </div>
            </div>

            <p className="text-slate-700 leading-relaxed whitespace-pre-line">{event.description}</p>

            {event.pastEventGallery && event.pastEventGallery.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100">
                <h2 className="text-base font-bold text-slate-900 mb-3">Event Gallery</h2>
                <div className="grid grid-cols-2 gap-3">
                  {event.pastEventGallery.map((img, i) => (
                    <div key={i} className="rounded-xl overflow-hidden border border-slate-200">
                      <img src={img.url} alt={img.caption || event.title} className="w-full h-36 object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-2">Event Registration</h2>
              <p className="text-xs text-slate-500 mb-4">
                {event.registrationStatus === 'CANCELLED'
                  ? 'This event has been cancelled.'
                  : isFull
                    ? 'Maximum event capacity has been reached.'
                    : event.registrationStatus === 'CLOSED'
                      ? 'Registration is closed.'
                      : 'Reserve your spot below.'}
              </p>

              {msg && (
                <div
                  className={`mb-4 p-3 rounded-xl text-xs ${
                    msg.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    {msg.type === 'ok' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    <span>{msg.text}</span>
                  </div>
                  {msg.token && (
                    <p className="mt-1 font-mono bg-white/80 px-2 py-1 rounded border border-emerald-200">
                      Token: {msg.token}
                    </p>
                  )}
                </div>
              )}

              {canRegister && (
                <form onSubmit={handleRegister} className="space-y-3">
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                  />
                  <input
                    type="tel"
                    placeholder="Phone (+91 98765 43210)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Batch (e.g., 2022)"
                      value={batch}
                      onChange={(e) => setBatch(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Department"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    {submitting ? 'Registering...' : 'Confirm Registration'}
                  </button>
                </form>
              )}
            </div>

            {/* Cancel Registration Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-2">Cancel Registration</h3>
              {cancelMsg && (
                <p className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 mb-3">
                  {cancelMsg}
                </p>
              )}
              <form onSubmit={handleCancel} className="space-y-2.5">
                <input
                  type="email"
                  required
                  placeholder="Registered Email"
                  value={cancelEmail}
                  onChange={(e) => setCancelEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Cancellation Token"
                  value={cancelToken}
                  onChange={(e) => setCancelToken(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel My Spot
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
