import { notFound, redirect } from 'next/navigation';
import LegacyDepartmentChooser from '@/components/features/institution/LegacyDepartmentChooser';
import { isValidDepartmentSlug } from '@/components/features/institution/institutionRouting';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function LegacyDepartmentRoute({ params }: PageProps) {
  const { slug } = await params;
  const normalized = (slug || '').trim().toLowerCase();

  if (!isValidDepartmentSlug(normalized)) {
    notFound();
  }

  if (normalized === 'mechanical' || normalized === 'drone-technology') {
    redirect(`/institution/sbp-azamgarh/departments/${normalized}`);
  }

  return <LegacyDepartmentChooser departmentSlug={normalized} />;
}
