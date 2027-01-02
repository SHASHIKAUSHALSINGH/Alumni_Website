import type { Alumni, Institution } from '@/types';

export const HOME_MOTION_TRANSITION = {
  duration: 0.3,
  ease: [0.22, 1, 0.36, 1] as const,
};

export const HOME_VIEWPORT = {
  once: true,
  amount: 0.2,
} as const;

export type CampusFilterKey = 'all' | 'sbp-azamgarh' | 'gp-bhilihili';

export interface FeaturedAlumniItem {
  id: string;
  publicId: string;
  name: string;
  batch: string;
  branch: string;
  campusSlug: 'sbp-azamgarh' | 'gp-bhilihili' | null;
  campusName: string;
  role: string;
  company: string;
  location: string;
  bio: string;
  linkedin: string;
  photoUrl: string;
  profileUrl: string;
}

export const FALLBACK_EMPLOYERS = [
  'UPPWD',
  'Indian Railways',
  'UPPCL',
  'L&T',
  'DeHaat',
  'TCS',
  'BHEL',
];

export function safeHttpUrl(url?: string): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  return /^https?:\/\/\S+$/i.test(trimmed) ? trimmed : '';
}

function matchCampusText(text?: string | null): 'sbp-azamgarh' | 'gp-bhilihili' | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  if (lower.includes('gp-bhilihili') || lower.includes('bhilihili')) {
    return 'gp-bhilihili';
  }
  if (
    lower.includes('sbp-azamgarh') ||
    lower.includes('sbp') ||
    lower.includes('savitri')
  ) {
    return 'sbp-azamgarh';
  }
  return null;
}

export function resolveCampusSlug(
  item: Alumni,
  institutions: Institution[] = []
): 'sbp-azamgarh' | 'gp-bhilihili' | null {
  const instRef = item.institutionId;

  if (instRef && typeof instRef === 'object') {
    if (instRef.slug === 'sbp-azamgarh' || instRef.slug === 'gp-bhilihili') {
      return instRef.slug;
    }
    const fromObj =
      matchCampusText(instRef.slug) ||
      matchCampusText(instRef.shortName) ||
      matchCampusText(instRef.name);
    if (fromObj) return fromObj;
  }

  if (typeof instRef === 'string' && instRef.trim()) {
    const trimmed = instRef.trim();
    if (trimmed === 'sbp-azamgarh' || trimmed === 'gp-bhilihili') {
      return trimmed;
    }
    const matched = institutions.find(
      (inst) => inst._id === trimmed || inst.slug === trimmed
    );
    if (matched) {
      if (matched.slug === 'sbp-azamgarh' || matched.slug === 'gp-bhilihili') {
        return matched.slug;
      }
      const fromMatched =
        matchCampusText(matched.slug) ||
        matchCampusText(matched.shortName) ||
        matchCampusText(matched.name);
      if (fromMatched) return fromMatched;
    }
    const fromString = matchCampusText(trimmed);
    if (fromString) return fromString;
  }

  const legacyName = (item as { institutionName?: string }).institutionName;
  return matchCampusText(legacyName);
}

export function getCampusDisplayName(
  item: Alumni,
  institutions: Institution[] = []
): string {
  const slug = resolveCampusSlug(item, institutions);
  if (slug === 'sbp-azamgarh') return 'SBP GP Azamgarh';
  if (slug === 'gp-bhilihili') return 'GP Bhilihili';
  return '';
}

export function mapFeaturedAlumni(
  item: Alumni,
  institutions: Institution[] = []
): FeaturedAlumniItem {
  const id = String(item.publicId || item._id || '');
  const campusSlug = resolveCampusSlug(item, institutions);
  const campusName = getCampusDisplayName(item, institutions);

  const branch =
    typeof item.departmentId === 'object' && item.departmentId
      ? item.departmentId.name || item.departmentId.shortName || ''
      : item.department || item.branch || '';

  const rawBio = (item.biography || item.bio || '').trim();
  const bio = rawBio.length >= 3 ? rawBio : '';

  const photoUrl = (item.photoUrl || item.photo || item.profilePhoto || '').trim();

  return {
    id,
    publicId: id,
    name: (item.name || item.fullName || 'Alumni').trim(),
    batch: item.graduationYear
      ? String(item.graduationYear)
      : item.batch
        ? String(item.batch).trim()
        : '',
    branch: branch.trim(),
    campusSlug,
    campusName,
    role: (item.currentDesignation || item.role || item.jobTitle || '').trim(),
    company: (item.currentCompany || item.company || item.companyName || '').trim(),
    location: (item.currentCity || item.location || item.currentLocation || '').trim(),
    bio,
    linkedin: safeHttpUrl(item.linkedInUrl || item.linkedin || item.linkedinProfile),
    photoUrl,
    profileUrl: `/alumni/${encodeURIComponent(id)}`,
  };
}

const CANONICAL_EMPLOYER_RULES: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /^(uppwd|up\s*pwd|uttar\s+pradesh\s+public\s+works\s+department.*)$/i, canonical: 'UPPWD' },
  { pattern: /^(l\s*&\s*t.*|larsen\s*(&|and)\s*t(?:ou|uo|u)r?bo.*)$/i, canonical: 'L&T' },
  { pattern: /^indian\s+railways?.*$/i, canonical: 'Indian Railways' },
  { pattern: /^(central\s+coalfields.*|coal\s+india.*)$/i, canonical: 'Coal India' },
  { pattern: /^(tata\s+consultancy.*|tcs)$/i, canonical: 'TCS' },
  { pattern: /^hcl\s*tech.*$/i, canonical: 'HCLTech' },
  { pattern: /^dehaat$/i, canonical: 'DeHaat' },
  { pattern: /^(uppcl|uttar\s+pradesh\s+power\s+corp.*)$/i, canonical: 'UPPCL' },
  { pattern: /^(hpcl|hindustan\s+petroleum.*)$/i, canonical: 'HPCL' },
  { pattern: /^(cpwd|central\s+public\s+works.*)$/i, canonical: 'CPWD' },
  { pattern: /^(bro|border\s+roads\s+org.*)$/i, canonical: 'BRO' },
  { pattern: /^adani(\s+group|\s+.*)?$/i, canonical: 'Adani Group' },
  { pattern: /^rishikirti\s+technologies.*$/i, canonical: 'Rishikirti Technologies' },
  { pattern: /^(bhel|bharat\s+heavy\s+electricals.*)$/i, canonical: 'BHEL' },
  { pattern: /^drdo.*$/i, canonical: 'DRDO' },
  { pattern: /^isro.*$/i, canonical: 'ISRO' },
  { pattern: /^ntpc.*$/i, canonical: 'NTPC' },
  { pattern: /^ongc.*$/i, canonical: 'ONGC' },
  { pattern: /^(pgcil|power\s*grid.*)$/i, canonical: 'PGCIL' },
  { pattern: /^(hal|hindustan\s+aeronautics.*)$/i, canonical: 'HAL' },
  { pattern: /^sail.*$/i, canonical: 'SAIL' },
  { pattern: /^gail.*$/i, canonical: 'GAIL' },
  { pattern: /^(iocl|indian\s+oil.*)$/i, canonical: 'IOCL' },
  { pattern: /^up\s*jal\s*nigam.*$/i, canonical: 'UP Jal Nigam' },
  { pattern: /^nhai.*$/i, canonical: 'NHAI' },
  { pattern: /^dmrc.*$/i, canonical: 'DMRC' },
  { pattern: /^maruti\s+suzuki.*$/i, canonical: 'Maruti Suzuki' },
  { pattern: /^tata\s+motors.*$/i, canonical: 'Tata Motors' },
  { pattern: /^infosys.*$/i, canonical: 'Infosys' },
  { pattern: /^wipro.*$/i, canonical: 'Wipro' },
];

const IGNORED_EMPLOYER_PATTERNS = [
  /\bmarriage\s*hall\b/i,
  /^student$/i,
  /^n\/?a$/i,
  /^none$/i,
  /^nil$/i,
  /^null$/i,
  /^self(\s*-?\s*employed)?$/i,
  /^unemployed$/i,
  /^fresher$/i,
  /^looking.*$/i,
  /^[-–—.]+$/,
];

function normalizeEmployerName(
  raw?: string
): { name: string; isCanonical: boolean } | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2) return null;

  for (const ignored of IGNORED_EMPLOYER_PATTERNS) {
    if (ignored.test(cleaned)) return null;
  }

  for (const rule of CANONICAL_EMPLOYER_RULES) {
    if (rule.pattern.test(cleaned)) {
      return { name: rule.canonical, isCanonical: true };
    }
  }

  if (cleaned.length > 36) {
    return null;
  }

  return { name: cleaned, isCanonical: false };
}

function getEmployerDedupeKey(name: string): string {
  const stripped = name
    .toLowerCase()
    .replace(
      /\b(pvt\.?|private|ltd\.?|limited|llp|inc\.?|gurgaon|gurugram|noida|haryana|delhi|uttar\s+pradesh|india)\b/gi,
      ' '
    )
    .replace(/[^a-z0-9&]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped || name.toLowerCase();
}

export function extractUniqueEmployers(
  companiesFromFilter: string[] = [],
  alumniList: Alumni[] = [],
  featuredAlumni: Alumni[] = []
): string[] {
  const featuredCompanies = featuredAlumni.map(
    (a) => a.currentCompany || a.company || a.companyName || ''
  );
  const alumniCompanies = alumniList.map(
    (a) => a.currentCompany || a.company || a.companyName || ''
  );

  // Tier 1: Featured alumni companies
  const tier1 = featuredCompanies;
  // Tier 2: Canonical PSUs / enterprises from filters and alumniList
  const tier2 = [...companiesFromFilter, ...alumniCompanies].filter((raw) => {
    const parsed = normalizeEmployerName(raw);
    return parsed?.isCanonical === true;
  });
  // Tier 3: Remaining clean employers from alumniList and filters
  const tier3 = [...alumniCompanies, ...companiesFromFilter];

  const seenKeys = new Map<string, { index: number; isCanonical: boolean }>();
  const unique: string[] = [];

  for (const candidate of [...tier1, ...tier2, ...tier3]) {
    const parsed = normalizeEmployerName(candidate);
    if (!parsed) continue;

    const key = getEmployerDedupeKey(parsed.name);
    const existing = seenKeys.get(key);

    if (existing) {
      if (
        !existing.isCanonical &&
        !parsed.isCanonical &&
        parsed.name.length < unique[existing.index].length
      ) {
        unique[existing.index] = parsed.name;
      }
      continue;
    }

    if (unique.length >= 28) continue;

    seenKeys.set(key, { index: unique.length, isCanonical: parsed.isCanonical });
    unique.push(parsed.name);
  }

  if (unique.length < 4) {
    return [...FALLBACK_EMPLOYERS];
  }

  return unique;
}
