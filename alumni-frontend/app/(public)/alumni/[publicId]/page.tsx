import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AlumniProfile, { type AlumniProfileData } from '@/components/features/alumni/AlumniProfile';
import { API_BASE } from '@/lib/api';

interface ProfilePageProps {
  params: Promise<{ publicId: string }>;
}

async function fetchPublicProfile(publicId: string): Promise<AlumniProfileData | null> {
  const cleanId = (publicId || '').trim();
  if (!cleanId) return null;

  const response = await fetch(`${API_BASE}/alumni/${encodeURIComponent(cleanId)}`, {
    cache: 'no-store',
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch alumni profile (${response.status})`);
  }

  const json = await response.json();
  return json?.data || null;
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { publicId } = await params;
  try {
    const profile = await fetchPublicProfile(publicId);
    if (!profile) {
      return {
        title: 'Profile Not Found | Alumni Network',
      };
    }

    const subtitleParts = [
      profile.department,
      profile.batch ? `Batch of ${profile.batch}` : '',
    ].filter(Boolean);

    return {
      title: `${profile.name} | ${subtitleParts.join(' • ')} | Alumni Network`,
      description:
        profile.displayHeadline ||
        `${profile.name} — ${subtitleParts.join(', ')} on the Official Polytechnic Alumni Network.`,
    };
  } catch {
    return {
      title: 'Alumni Profile | Alumni Network',
    };
  }
}

export default async function AlumniProfilePage({ params }: ProfilePageProps) {
  const { publicId } = await params;
  const profile = await fetchPublicProfile(publicId);

  if (!profile) {
    notFound();
  }

  return <AlumniProfile profile={profile} />;
}
