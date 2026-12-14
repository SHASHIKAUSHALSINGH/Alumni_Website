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
    description: `Explore ${meta.name}: academic departments, administration, facilities, milestones, and alumni directory.`,
  };
}

export default async function InstitutionSlugPage({ params }: PageProps) {
  const { institutionSlug } = await params;
  if (!isValidInstitutionSlug(institutionSlug)) {
    notFound();
  }

  return <InstitutionPage initialInstitutionSlug={institutionSlug} />;
}
