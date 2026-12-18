const crypto = require('crypto');
const xlsx = require('xlsx');
const Alumni = require('../models/Alumni');
const Institution = require('../models/Institution');
const Department = require('../models/Department');
const ImportHistory = require('../models/ImportHistory');
const { normalizeAliasKey } = require('../seeds/institutions');
const { normalizePhone } = require('../utils/phone');
const { canAccessInstitution } = require('../middleware/rbac');
const { logAuditEvent } = require('./auditLogger');
const { ALUMNI_STATUS } = require('../constants');

const DEFAULT_HEADER_ALIASES = {
  fullName: ['full name', 'name', 'fullname', 'student name', 'alumni name'],
  institutionCode: ['institution code', 'institution', 'college', 'campus', 'institution slug'],
  department: ['department', 'branch', 'dept', 'stream', 'course'],
  graduationYear: ['graduation year', 'passout year', 'passing year', 'batch', 'year'],
  enrollmentNumber: ['enrollment number', 'enrollment no', 'roll no', 'roll number', 'enrollment'],
  email: ['email', 'email address', 'e-mail'],
  mobile: ['mobile', 'mobile no.', 'mobile no', 'phone', 'phone no.', 'phone no', 'contact', 'mobile number'],
  employmentStatus: ['employment status', 'current status', 'status'],
  company: ['company', 'company / organization', 'organization', 'organisation', 'employer', 'company name'],
  designation: ['designation', 'current job title/role', 'job title', 'role', 'position', 'current role'],
  city: ['city', 'current location', 'location', 'current city'],
  linkedin: ['linkedin', 'linkedin profile', 'linkedin url', 'linkedin link'],
  photoUrl: [
    'photo url', 'cloudinary direct link', 'photo thumbnail url',
    'photo drive link', 'photo link', 'image url', 'photo', 'profile photo'
  ]
};

const GOVT_KEYWORDS = [
  'pwd', 'uppwd', 'railway', 'loco pilot', 'uppcl', 'cpwd',
  'coal india', 'ccl', 'drdo', 'isro', 'pgcil', 'hal', 'police', 'govt', 'government'
];

const sanitizeCellText = (val) => {
  if (val === undefined || val === null) return '';
  const str = String(val).trim();
  if (['nan', 'null', 'na', 'n/a', 'none', '-', '.'].includes(str.toLowerCase())) {
    return '';
  }
  return str;
};

const formatExternalPhotoUrl = (raw) => {
  const str = sanitizeCellText(raw);
  if (!str) return '';
  if (!/^https?:\/\/\S+$/i.test(str)) return '';
  if (str.includes('lh3.googleusercontent.com')) return str;
  const match = str.match(/\/d\/([a-zA-Z0-9_-]+)/) || str.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://lh3.googleusercontent.com/d/${match[1]}`;
  }
  return str;
};

const pickCell = (normalizedRow, canonicalField, customMapping = {}) => {
  const customHeader = customMapping[canonicalField];
  if (customHeader && typeof customHeader === 'string') {
    const val = normalizedRow[customHeader.trim().toLowerCase()];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  const aliases = DEFAULT_HEADER_ALIASES[canonicalField] || [];
  for (const alias of aliases) {
    const val = normalizedRow[alias.toLowerCase()];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
};

/**
 * Neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR) on exported CSV/Excel cells.
 */
const escapeFormulaCell = (val) => {
  const str = val === undefined || val === null ? '' : String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
};

const buildErrorCsv = (errorRows = []) => {
  const header = 'Row Number,Name,Email,Reason';
  const lines = errorRows.map((row) => {
    const cols = [row.rowNumber, row.name || '', row.email || '', row.reason || ''].map((c) => {
      const safe = escapeFormulaCell(String(c)).replace(/"/g, '""');
      return `"${safe}"`;
    });
    return cols.join(',');
  });
  return [header, ...lines].join('\n');
};

/**
 * Parses, maps, validates, and checks in-file + DB duplicates without modifying the database.
 */
const analyzeImportFile = async ({
  buffer,
  fileName,
  defaultInstitutionId = null,
  columnMapping = {},
  admin
}) => {
  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const rawRows = sheetName ? xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' }) : [];

  const detectedHeaders = rawRows.length > 0 ? Object.keys(rawRows[0]).map((h) => h.trim()) : [];

  const [institutions, departments, existingAlumni] = await Promise.all([
    Institution.find({}).lean(),
    Department.find({}).lean(),
    Alumni.find({}).select('email normalizedEmail phone mobile').lean()
  ]);

  const instByKey = new Map();
  for (const inst of institutions) {
    instByKey.set(String(inst._id), inst);
    instByKey.set(inst.slug.toLowerCase(), inst);
    if (inst.institutionCode) instByKey.set(inst.institutionCode.toLowerCase(), inst);
    if (inst.legacyKey) instByKey.set(inst.legacyKey.toLowerCase(), inst);
    instByKey.set(inst.name.toLowerCase(), inst);
    instByKey.set(inst.shortName.toLowerCase(), inst);
  }

  let defaultInstitution = null;
  if (defaultInstitutionId) {
    defaultInstitution = instByKey.get(String(defaultInstitutionId)) || null;
    if (defaultInstitution && !canAccessInstitution(admin, defaultInstitution._id)) {
      throw Object.assign(new Error('Forbidden for the selected default institution'), { statusCode: 403 });
    }
  }

  const deptsByInst = new Map();
  for (const dept of departments) {
    const instIdStr = String(dept.institutionId);
    if (!deptsByInst.has(instIdStr)) deptsByInst.set(instIdStr, new Map());
    const map = deptsByInst.get(instIdStr);
    for (const token of [dept.name, dept.shortName, dept.slug, dept.departmentCode, ...(dept.historicalAliases || [])]) {
      const k = normalizeAliasKey(token);
      if (k) map.set(k, dept);
    }
  }

  const existingEmails = new Set();
  const existingPhones = new Set();
  for (const rec of existingAlumni) {
    const em = (rec.normalizedEmail || rec.email || '').trim().toLowerCase();
    if (em) existingEmails.add(em);
    const ph = normalizePhone(rec.phone || rec.mobile || '');
    if (ph.valid && !ph.isEmpty) existingPhones.add(ph.e164);
  }

  const seenEmailsInFile = new Set();
  const seenPhonesInFile = new Set();

  const validRecords = [];
  const previewRows = [];
  const errorRows = [];
  let duplicateInFileCount = 0;
  let duplicateInDbCount = 0;

  const currentYear = new Date().getFullYear();

  rawRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2; // 1-based header + data row
    const normalizedRow = {};
    for (const k of Object.keys(rawRow)) {
      normalizedRow[k.trim().toLowerCase()] = rawRow[k];
    }

    const fullName = sanitizeCellText(pickCell(normalizedRow, 'fullName', columnMapping));
    const email = sanitizeCellText(pickCell(normalizedRow, 'email', columnMapping)).toLowerCase();
    const rawInst = sanitizeCellText(pickCell(normalizedRow, 'institutionCode', columnMapping));
    const rawDept = sanitizeCellText(pickCell(normalizedRow, 'department', columnMapping));
    const rawYear = sanitizeCellText(pickCell(normalizedRow, 'graduationYear', columnMapping));
    const enrollmentNumber = sanitizeCellText(pickCell(normalizedRow, 'enrollmentNumber', columnMapping));
    const rawMobile = sanitizeCellText(pickCell(normalizedRow, 'mobile', columnMapping));
    const employmentStatus = sanitizeCellText(pickCell(normalizedRow, 'employmentStatus', columnMapping));
    const rawCompany = sanitizeCellText(pickCell(normalizedRow, 'company', columnMapping));
    const rawDesignation = sanitizeCellText(pickCell(normalizedRow, 'designation', columnMapping));
    const city = sanitizeCellText(pickCell(normalizedRow, 'city', columnMapping));
    const rawLinkedin = sanitizeCellText(pickCell(normalizedRow, 'linkedin', columnMapping));
    const photoUrl = formatExternalPhotoUrl(pickCell(normalizedRow, 'photoUrl', columnMapping));

    // Skip completely blank trailing lines
    if (!fullName && !email && !rawMobile && !rawDept) {
      return;
    }

    const fail = (status, reason) => {
      errorRows.push({ rowNumber, name: fullName, email, reason });
      previewRows.push({
        rowNumber,
        name: fullName,
        email,
        department: rawDept,
        batch: rawYear,
        status,
        reason
      });
    };

    if (!fullName) return fail('INVALID', 'Full Name is required');
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) return fail('INVALID', 'Valid Email is required');

    // Institution resolution
    const resolvedInst = rawInst
      ? instByKey.get(rawInst.toLowerCase()) || instByKey.get(rawInst)
      : defaultInstitution;
    if (!resolvedInst) {
      return fail('INVALID', rawInst ? `Unknown institution "${rawInst}"` : 'Institution Code or default institution is required');
    }
    if (!canAccessInstitution(admin, resolvedInst._id)) {
      return fail('INVALID', `No admin permission for institution ${resolvedInst.shortName}`);
    }

    // Department resolution inside resolved institution
    const instDeptMap = deptsByInst.get(String(resolvedInst._id));
    const resolvedDept = rawDept && instDeptMap ? instDeptMap.get(normalizeAliasKey(rawDept)) : null;
    if (!resolvedDept) {
      return fail('INVALID', `Department "${rawDept || '(empty)'}" is not mapped in ${resolvedInst.shortName}`);
    }

    // Graduation year validation
    const gradYear = Number.parseInt(rawYear, 10);
    const minYear = resolvedInst.establishedYear || 1963;
    if (!Number.isInteger(gradYear) || gradYear < minYear || gradYear > currentYear + 1) {
      return fail('INVALID', `Graduation Year "${rawYear}" is outside ${minYear}-${currentYear + 1}`);
    }

    // Phone normalization
    const phoneCheck = normalizePhone(rawMobile, '+91');
    if (!phoneCheck.valid) {
      return fail('INVALID', phoneCheck.error || 'Invalid phone number');
    }

    // LinkedIn validation if present
    const safeLinkedin = rawLinkedin && /^https?:\/\/\S+$/i.test(rawLinkedin) ? rawLinkedin : '';
    if (rawLinkedin && !safeLinkedin) {
      return fail('INVALID', 'LinkedIn URL must start with http:// or https://');
    }

    // Duplicate detection (in-file first, then DB — never silently overwrite)
    if (seenEmailsInFile.has(email) || (!phoneCheck.isEmpty && seenPhonesInFile.has(phoneCheck.e164))) {
      duplicateInFileCount += 1;
      return fail('DUPLICATE_IN_FILE', 'Duplicate email or phone inside uploaded file');
    }

    if (existingEmails.has(email) || (!phoneCheck.isEmpty && existingPhones.has(phoneCheck.e164))) {
      duplicateInDbCount += 1;
      return fail('DUPLICATE_IN_DB', 'Matching alumni record already exists in database (preserved)');
    }

    seenEmailsInFile.add(email);
    if (!phoneCheck.isEmpty) seenPhonesInFile.add(phoneCheck.e164);

    // Derive employment sector
    const combinedRole = `${rawDesignation} ${rawCompany} ${employmentStatus}`.toLowerCase();
    let employmentSector = null;
    if (employmentStatus.toLowerCase().includes('higher') || employmentStatus.toLowerCase().includes('study')) {
      employmentSector = 'HIGHER_EDUCATION';
    } else if (rawCompany || rawDesignation) {
      const isGovt = GOVT_KEYWORDS.some((kw) => combinedRole.includes(kw));
      employmentSector = isGovt ? 'GOVERNMENT' : 'PRIVATE';
    }

    const parts = fullName.split(/\s+/);
    const doc = {
      firstName: parts[0] || fullName,
      lastName: parts.slice(1).join(' '),
      name: fullName,
      fullName,
      email,
      normalizedEmail: email,
      phone: phoneCheck.e164,
      mobile: phoneCheck.e164,
      institutionId: resolvedInst._id,
      departmentId: resolvedDept._id,
      enrollmentNumber,
      batch: String(gradYear),
      passoutYear: gradYear,
      graduationYear: gradYear,
      department: resolvedDept.name,
      branch: resolvedDept.name,
      currentStatus: employmentStatus,
      employmentStatus,
      isCurrentlyEmployed: Boolean(rawCompany || rawDesignation),
      employmentType: employmentSector,
      employmentSector,
      role: rawDesignation,
      currentDesignation: rawDesignation,
      company: rawCompany,
      currentCompany: rawCompany,
      location: city,
      currentCity: city,
      linkedin: safeLinkedin,
      linkedInUrl: safeLinkedin,
      photo: photoUrl,
      photoUrl,
      displayHeadline:
        rawDesignation && rawCompany ? `${rawDesignation} at ${rawCompany}` : rawDesignation || rawCompany || '',
      registrationSource: 'BULK_IMPORT',
      status: ALUMNI_STATUS.APPROVED,
      approvalStatus: 'APPROVED',
      visibilityStatus: 'PUBLISHED'
    };

    validRecords.push({ rowNumber, doc });
    previewRows.push({
      rowNumber,
      name: fullName,
      email,
      institution: resolvedInst.shortName,
      department: resolvedDept.name,
      batch: String(gradYear),
      status: 'VALID',
      reason: ''
    });
  });

  return {
    fileName,
    fileHash,
    detectedHeaders,
    summary: {
      totalRows: previewRows.length,
      validCount: validRecords.length,
      duplicateInFileCount,
      duplicateInDbCount,
      invalidCount: errorRows.length - duplicateInFileCount - duplicateInDbCount
    },
    validRecords,
    previewRows: previewRows.slice(0, 200),
    errorRows,
    errorReportCsv: buildErrorCsv(errorRows)
  };
};

const commitAnalyzedImport = async ({ analysis, defaultInstitutionId = null, admin, req = null }) => {
  let insertedCount = 0;
  const runtimeErrors = [...analysis.errorRows];

  for (const item of analysis.validRecords) {
    try {
      await Alumni.create(item.doc);
      insertedCount += 1;
    } catch (err) {
      const reason =
        err && err.code === 11000
          ? 'Duplicate record encountered during insert (preserved existing)'
          : err.message;
      runtimeErrors.push({
        rowNumber: item.rowNumber,
        name: item.doc.name,
        email: item.doc.email,
        reason
      });
    }
  }

  const skippedDuplicateCount =
    analysis.summary.duplicateInFileCount + analysis.summary.duplicateInDbCount;
  const failedCount = Math.max(0, runtimeErrors.length - skippedDuplicateCount);

  const history = await ImportHistory.create({
    importedBy: admin.id,
    importedByUsername: admin.username,
    institutionId: defaultInstitutionId || null,
    fileName: analysis.fileName,
    fileHash: analysis.fileHash,
    totalRows: analysis.summary.totalRows,
    validRows: analysis.validRecords.length,
    insertedCount,
    skippedDuplicateCount,
    failedCount,
    errorRows: runtimeErrors.slice(0, 500),
    status: runtimeErrors.length > 0 ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED'
  });

  await logAuditEvent({
    req,
    admin,
    action: 'BULK_IMPORT_EXECUTED',
    entityType: 'ImportHistory',
    entityId: history._id,
    institutionId: defaultInstitutionId || null,
    summary: `${admin.username} imported ${insertedCount} alumni from ${analysis.fileName} (skipped duplicates=${skippedDuplicateCount}, failed=${failedCount})`,
    metadata: {
      fileName: analysis.fileName,
      insertedCount,
      skippedDuplicateCount,
      failedCount
    }
  });

  return {
    importId: history._id,
    insertedCount,
    skippedDuplicateCount,
    failedCount,
    errorRows: runtimeErrors,
    errorReportCsv: buildErrorCsv(runtimeErrors)
  };
};

module.exports = {
  analyzeImportFile,
  commitAnalyzedImport,
  escapeFormulaCell,
  buildErrorCsv
};
