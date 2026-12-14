import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { API_BASE } from '@/lib/api';
import EventDetailClient from './EventDetailClient';
import type { AlumniEvent } from '@/types';

async function fetchEvent(slug: string): Promise<AlumniEvent | null> {
  const res = await fetch(`${API_BASE}/events/${encodeURIComponent(slug)}`, {
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.data || null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ev = await fetchEvent(slug);
  if (!ev) return { title: 'Event Not Found | Alumni Network' };
  return {
    title: `${ev.title} | Alumni Events`,
    description: ev.description.slice(0, 155),
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ev = await fetchEvent(slug);
  if (!ev) notFound();
  return <EventDetailClient initialEvent={ev} />;
}
