const { normalizePhone } = require('../../src/utils/phone');
const {
  escapeRegex,
  normalizeText,
  hasNoSqlOperator,
  parsePagination,
  pickSort,
  isIgnorableToken
} = require('../../src/utils/query');
const {
  extractEmployerRaw,
  extractCityRaw,
  normalizeEmployer,
  normalizeCity,
  buildNormalizedCompanyRegex,
  buildNormalizedCityRegex
} = require('../../src/utils/normalization');
const { publicAlumniFilter, sanitizePublicAlumni } = require('../../src/services/visibility');

describe('Phone utility (1.11)', () => {
  test('treats empty or null phone as optional valid empty string', () => {
    expect(normalizePhone('')).toEqual({
      e164: '',
      valid: true,
      isEmpty: true,
      isIndianMobile: false
    });
    expect(normalizePhone(null)).toEqual({
      e164: '',
      valid: true,
      isEmpty: true,
      isIndianMobile: false
    });
    expect(normalizePhone('   ')).toEqual({
      e164: '',
      valid: true,
      isEmpty: true,
      isIndianMobile: false
    });
  });

  test('normalizes standard 10-digit Indian mobile numbers with default +91', () => {
    expect(normalizePhone('9876543210')).toEqual({
      e164: '+919876543210',
      valid: true,
      isEmpty: false,
      isIndianMobile: true
    });
    expect(normalizePhone('98765 43210')).toEqual({
      e164: '+919876543210',
      valid: true,
      isEmpty: false,
      isIndianMobile: true
    });
  });

  test('normalizes Indian mobile numbers with trunk 0, 91, +91, or 0091 prefixes', () => {
    expect(normalizePhone('09876543210').e164).toBe('+919876543210');
    expect(normalizePhone('919876543210').e164).toBe('+919876543210');
    expect(normalizePhone('+91 98765-43210').e164).toBe('+919876543210');
    expect(normalizePhone('0091 9876543210').e164).toBe('+919876543210');
    expect(normalizePhone('+9109876543210').e164).toBe('+919876543210');
  });

  test('rejects invalid Indian mobile numbers', () => {
    expect(normalizePhone('5876543210').valid).toBe(false);
    expect(normalizePhone('987654321').valid).toBe(false);
    expect(normalizePhone('+911234567890').valid).toBe(false);
    expect(normalizePhone('not-a-phone').valid).toBe(false);
  });

  test('preserves and normalizes international phone numbers', () => {
    const us = normalizePhone('+1 (415) 555-2671');
    expect(us).toEqual({
      e164: '+14155552671',
      valid: true,
      isEmpty: false,
      isIndianMobile: false
    });

    const ukWithExplicitCc = normalizePhone('7911 123456', '+44');
    expect(ukWithExplicitCc).toEqual({
      e164: '+447911123456',
      valid: true,
      isEmpty: false,
      isIndianMobile: false
    });
  });
});

describe('Query utility (1.4 / Phase 3 / Phase 19)', () => {
  test('escapes regex metacharacters safely', () => {
    const escaped = escapeRegex('a.*(test)+[0]?');
    expect(() => new RegExp(escaped)).not.toThrow();
    expect(new RegExp(escaped).test('a.*(test)+[0]?')).toBe(true);
    expect(new RegExp(escaped).test('axxxtest0')).toBe(false);
  });

  test('normalizes whitespace and rejects non-strings cleanly', () => {
    expect(normalizeText('  Shashi   Kaushal  Singh \n')).toBe('Shashi Kaushal Singh');
    expect(normalizeText({ $ne: 'x' })).toBe('');
    expect(normalizeText(undefined)).toBe('');
  });

  test('detects NoSQL operator injection in query params', () => {
    expect(hasNoSqlOperator({ batch: { $ne: '2022' } })).toBe(true);
    expect(hasNoSqlOperator({ q: 'Shashi', batch: '2022' })).toBe(false);
    expect(hasNoSqlOperator({ '$where': '1==1' })).toBe(true);
  });

  test('bounds pagination parameters', () => {
    expect(parsePagination({ page: '2', limit: '12' })).toEqual({ page: 2, limit: 12, skip: 12 });
    expect(parsePagination({ page: '-4', limit: '9999' })).toEqual({ page: 1, limit: 50, skip: 0 });
    expect(parsePagination({})).toEqual({ page: 1, limit: 12, skip: 0 });
  });

  test('picks whitelisted sort with _id tiebreak', () => {
    expect(pickSort('name', 'asc', ['createdAt', 'name', 'passoutYear'])).toEqual({ name: 1, _id: 1 });
    expect(pickSort('$where', 'desc', ['createdAt', 'name'])).toEqual({ createdAt: -1, _id: -1 });
  });

  test('identifies placeholder tokens', () => {
    expect(isIgnorableToken('N/A')).toBe(true);
    expect(isIgnorableToken(' - ')).toBe(true);
    expect(isIgnorableToken('Gurugram')).toBe(false);
  });
});

describe('Public visibility rules (1.3 / 1.12)', () => {
  test('builds filter excluding non-approved, rejected/pending approvalStatus, and hidden/archived records while keeping legacy docs', () => {
    const filter = publicAlumniFilter();
    expect(filter).toEqual({
      status: 'approved',
      approvalStatus: { $nin: ['PENDING', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'REJECTED'] },
      visibilityStatus: { $nin: ['HIDDEN', 'ARCHIVED'] }
    });
  });

  test('strips private fields according to privacy settings (default private email/phone)', () => {
    const doc = {
      _id: '507f1f77bcf86cd799439011',
      publicId: 'abc123xyz0',
      name: 'Shashi Kaushal Singh',
      email: 'secret@example.com',
      normalizedEmail: 'secret@example.com',
      phone: '+919876543210',
      mobile: '+919876543210',
      enrollmentNumber: 'E12345',
      submissionKey: 'uuid-1',
      approvedBy: 'admin1',
      rejectionReason: 'none',
      company: 'DeHaat',
      location: 'Gurugram',
      linkedin: 'https://linkedin.com/in/shashi'
    };

    const sanitized = sanitizePublicAlumni(doc);
    expect(sanitized.email).toBeUndefined();
    expect(sanitized.normalizedEmail).toBeUndefined();
    expect(sanitized.phone).toBeUndefined();
    expect(sanitized.mobile).toBeUndefined();
    expect(sanitized.enrollmentNumber).toBeUndefined();
    expect(sanitized.submissionKey).toBeUndefined();
    expect(sanitized.approvedBy).toBeUndefined();
    expect(sanitized.company).toBe('DeHaat');
    expect(sanitized.publicId).toBe('abc123xyz0');
  });

  test('respects opt-in/opt-out privacy flags when present', () => {
    const doc = {
      _id: '507f1f77bcf86cd799439011',
      name: 'Test Alumni',
      email: 'visible@example.com',
      phone: '+919876543210',
      company: 'Hidden Corp',
      location: 'Hidden City',
      linkedin: 'https://linkedin.com/in/test',
      privacySettings: {
        showEmail: true,
        showPhone: false,
        showCurrentCompany: false,
        showLocation: false,
        showSocialLinks: false
      }
    };

    const sanitized = sanitizePublicAlumni(doc);
    expect(sanitized.email).toBe('visible@example.com');
    expect(sanitized.phone).toBeUndefined();
    expect(sanitized.company).toBeUndefined();
    expect(sanitized.companyName).toBeUndefined();
    expect(sanitized.location).toBeUndefined();
    expect(sanitized.currentLocation).toBeUndefined();
    expect(sanitized.linkedin).toBeUndefined();
    expect(sanitized.linkedinProfile).toBeUndefined();
  });
});

describe('Normalization utility (employer & city consistency)', () => {
  test('extracts employer and city consistently from current* and legacy fields', () => {
    expect(extractEmployerRaw({ company: 'Old Co', currentCompany: 'New Co' })).toBe('New Co');
    expect(extractEmployerRaw({ companyName: 'Legacy Co' })).toBe('Legacy Co');
    expect(extractCityRaw({ location: 'Lucknow', currentCity: 'Gurugram' })).toBe('Gurugram');
    expect(extractCityRaw({ currentLocation: 'Noida, UP' })).toBe('Noida, UP');
  });

  test('normalizes whitespace, casing, and trailing punctuation without merging distinct entities', () => {
    expect(normalizeEmployer('  JSW Steel Ltd.  ')).toEqual({
      key: 'jsw steel ltd',
      display: 'JSW Steel Ltd'
    });
    expect(normalizeEmployer('JSW Steel Ltd')).toEqual({
      key: 'jsw steel ltd',
      display: 'JSW Steel Ltd'
    });
    expect(normalizeEmployer('Tata Steel Ltd')).not.toEqual(
      normalizeEmployer('Tata Motors Ltd')
    );
    expect(normalizeEmployer('N/A')).toBeNull();
    expect(normalizeEmployer('---')).toBeNull();
  });

  test('normalizes primary city token cleanly', () => {
    expect(normalizeCity('  Gurugram, Haryana  ')).toEqual({
      key: 'gurugram',
      display: 'Gurugram'
    });
    expect(normalizeCity('Ranchi • Jharkhand')).toEqual({
      key: 'ranchi',
      display: 'Ranchi'
    });
    expect(normalizeCity('n/a')).toBeNull();
  });

  test('builds normalized regexes matching punctuation variants safely', () => {
    const companyRx = buildNormalizedCompanyRegex('JSW Steel Ltd');
    expect(companyRx.test('JSW Steel Ltd')).toBe(true);
    expect(companyRx.test('jsw steel ltd.')).toBe(true);
    expect(companyRx.test('  JSW   Steel Ltd,  ')).toBe(true);
    expect(companyRx.test('JSW Steel Holdings')).toBe(false);

    const cityRx = buildNormalizedCityRegex('Gurugram');
    expect(cityRx.test('Gurugram')).toBe(true);
    expect(cityRx.test('gurugram, India')).toBe(true);
    expect(cityRx.test('New Gurugram')).toBe(false);
  });
});
