import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import DepartmentDetailPage from '@/components/features/institution/DepartmentDetailPage';
import {
  INSTITUTION_DISPLAY_META,
  isValidDepartmentSlug,
  isValidInstitutionDepartment,
  isValidInstitutionSlug,
  type DepartmentSlug,
} from '@/components/features/institution/institutionRouting';

interface PageProps {
  params: Promise<{
    institutionSlug: string;
    departmentSlug: string;
  }>;
}

const DEPT_TITLES: Record<DepartmentSlug, string> = {
  civil: 'Department of Civil Engineering',
  electrical: 'Department of Electrical Engineering',
  electronics: 'Department of Electronics Engineering',
  mechanical: 'Department of Mechanical Engineering',
  'drone-technology': 'PG Diploma in Drone Technology',
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { institutionSlug, departmentSlug } = await params;

  if (
    !isValidInstitutionSlug(institutionSlug) ||
    !isValidDepartmentSlug(departmentSlug) ||
    !isValidInstitutionDepartment(institutionSlug, departmentSlug)
  ) {
    return {
      title: 'Department Not Found | Alumni Network',
    };
  }

  const instMeta = INSTITUTION_DISPLAY_META[institutionSlug];
  const deptTitle = DEPT_TITLES[departmentSlug];

  return {
    title: `${deptTitle} | ${instMeta.shortName} | Alumni Portal`,
    description: `Academic curriculum, intake, governance, and alumni directory for ${deptTitle} at ${instMeta.name}.`,
  };
}

export default async function InstitutionDepartmentPage({ params }: PageProps) {
  const { institutionSlug, departmentSlug } = await params;

  if (
    !isValidInstitutionSlug(institutionSlug) ||
    !isValidDepartmentSlug(departmentSlug) ||
    !isValidInstitutionDepartment(institutionSlug, departmentSlug)
  ) {
    notFound();
  }

  return (
    <DepartmentDetailPage
      institutionSlug={institutionSlug}
      initialSlug={departmentSlug}
    />
  );
}
