import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import InstitutionPage from '@/components/features/institution/InstitutionPage';
import {
  INSTITUTION_DISPLAY_META,
  isValidInstitutionSlug,
} from '@/components/features/institution/institutionRouting';

interface PageProps {
  params: Promise<{ institutionSlug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { institutionSlug } = await params;
  if (!isValidInstitutionSlug(institutionSlug)) {
    return { title: 'Institution Not Found | Alumni Network' };
  }
  const meta = INSTITUTION_DISPLAY_META[institutionSlug];
  return {
    title: `${meta.name} | Campus Profile & Departments | Alumni Network`,
    description: `Explore ${meta.name}: academic departments, administration, facilities, and alumni directory.`,
  };
}

export default async function InstitutionSlugPage({ params }: PageProps) {
  const { institutionSlug } = await params;
  if (!isValidInstitutionSlug(institutionSlug)) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#EBE7E2] py-24 px-4 text-center text-sm text-slate-600">
          Loading campus profile...
        </div>
      }
    >
      <InstitutionPage initialInstitutionSlug={institutionSlug} />
    </Suspense>
  );
}
