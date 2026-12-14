import { notFound, redirect } from 'next/navigation';
import LegacyDepartmentChooser from '@/components/features/institution/LegacyDepartmentChooser';
import { isValidDepartmentSlug } from '@/components/features/institution/institutionRouting';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function LegacyInstitutionDepartmentRoute({ params }: PageProps) {
  const { slug } = await params;
  const normalized = (slug || '').trim().toLowerCase();

  if (!isValidDepartmentSlug(normalized)) {
    notFound();
  }

  // Mechanical and PG Diploma in Drone Technology exist unambiguously only at SBP GP Azamgarh
  if (normalized === 'mechanical' || normalized === 'drone-technology') {
    redirect(`/institution/sbp-azamgarh/departments/${normalized}`);
  }

  // Civil, Electrical, Electronics exist at both institutions -> prompt user to pick institution
  return <LegacyDepartmentChooser departmentSlug={normalized} />;
}
