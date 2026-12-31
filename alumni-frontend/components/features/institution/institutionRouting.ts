export type InstitutionKey = 'sbp' | 'bhilihili';
export type InstitutionSlug = 'sbp-azamgarh' | 'gp-bhilihili';
export type DepartmentSlug =
  | 'civil'
  | 'electrical'
  | 'electronics'
  | 'mechanical'
  | 'drone-technology';

export const INSTITUTION_KEY_TO_SLUG: Record<InstitutionKey, InstitutionSlug> = {
  sbp: 'sbp-azamgarh',
  bhilihili: 'gp-bhilihili',
};

export const INSTITUTION_SLUG_TO_KEY: Record<InstitutionSlug, InstitutionKey> = {
  'sbp-azamgarh': 'sbp',
  'gp-bhilihili': 'bhilihili',
};

export const INSTITUTION_DISPLAY_META: Record<
  InstitutionSlug,
  {
    name: string;
    shortName: string;
    contactEmail: string;
    establishedYear: number;
    institutionCode: string;
  }
> = {
  'sbp-azamgarh': {
    name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
    shortName: 'SBP GP Azamgarh',
    contactEmail: 'sbpgpazamgarh@gmail.com',
    establishedYear: 1963,
    institutionCode: '4411',
  },
  'gp-bhilihili': {
    name: 'Government Polytechnic Bhilihili, Azamgarh',
    shortName: 'GP Bhilihili',
    contactEmail: 'gpazamgarh.bhilihili@gmail.com',
    establishedYear: 2010,
    institutionCode: '4448',
  },
};

export const VALID_DEPARTMENTS_BY_INSTITUTION: Record<
  InstitutionSlug,
  readonly DepartmentSlug[]
> = {
  'sbp-azamgarh': [
    'civil',
    'electrical',
    'electronics',
    'mechanical',
    'drone-technology',
  ],
  'gp-bhilihili': ['civil', 'electrical', 'electronics'],
};

export function isValidInstitutionSlug(slug: string): slug is InstitutionSlug {
  return slug === 'sbp-azamgarh' || slug === 'gp-bhilihili';
}

export function isValidDepartmentSlug(slug: string): slug is DepartmentSlug {
  return (
    slug === 'civil' ||
    slug === 'electrical' ||
    slug === 'electronics' ||
    slug === 'mechanical' ||
    slug === 'drone-technology'
  );
}

export function isValidInstitutionDepartment(
  institutionSlug: string,
  departmentSlug: string
): boolean {
  if (!isValidInstitutionSlug(institutionSlug)) return false;
  if (!isValidDepartmentSlug(departmentSlug)) return false;
  return VALID_DEPARTMENTS_BY_INSTITUTION[institutionSlug].includes(departmentSlug);
}
