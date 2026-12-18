const Alumni = require('../models/Alumni');
const { EMPLOYMENT_SECTORS } = require('../models/Alumni');
const Institution = require('../models/Institution');
const Department = require('../models/Department');
const { normalizeAliasKey } = require('../seeds/institutions');
const {
  escapeRegex,
  normalizeText,
  isIgnorableToken,
  hasNoSqlOperator,
  parsePagination,
  pickSort
} = require('../utils/query');
const {
  publicAlumniFilter,
  PUBLIC_INTERNAL_EXCLUSION,
  sanitizePublicAlumni
} = require('./visibility');

class SearchValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SearchValidationError';
  }
}

const isValidObjectId = (val) =>
  typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val);

const resolveInstitution = async (token, activeInstitutions) => {
  const norm = normalizeText(token);
  if (!norm || norm.toLowerCase() === 'all' || norm.toLowerCase() === 'all institutions') {
    return { active: false, institution: null };
  }

  const lower = norm.toLowerCase();
  const matched = activeInstitutions.find(
    (inst) =>
      String(inst._id) === norm ||
      inst.slug === lower ||
      (inst.legacyKey && inst.legacyKey.toLowerCase() === lower)
  );

  return { active: true, institution: matched || null };
};

const buildDepartmentCondition = (token, availableDepartments, hasInstitutionFilter) => {
  const norm = normalizeText(token);
  if (!norm || norm.toLowerCase() === 'all' || norm.toLowerCase() === 'all departments') {
    return null;
  }

  const normKey = normalizeAliasKey(norm);
  const matchedDepts = availableDepartments.filter((dept) => {
    if (isValidObjectId(norm) && String(dept._id) === norm) return true;
    if (dept.slug === normKey) return true;
    if (normalizeAliasKey(dept.name) === normKey) return true;
    if (normalizeAliasKey(dept.shortName) === normKey) return true;
    return (dept.historicalAliases || []).some((a) => normalizeAliasKey(a) === normKey);
  });

  if (matchedDepts.length === 0) {
    if (hasInstitutionFilter) {
      return { _id: { $in: [] } };
    }
    const exactRegex = new RegExp(`^${escapeRegex(norm)}$`, 'i');
    return { $or: [{ department: exactRegex }, { branch: exactRegex }] };
  }

  const deptIds = matchedDepts.map((d) => d._id);
  const aliasSet = new Set();
  for (const dept of matchedDepts) {
    aliasSet.add(dept.name);
    for (const alias of dept.historicalAliases || []) {
      if (alias) aliasSet.add(alias);
    }
  }
  const aliasRegexes = Array.from(aliasSet).map(
    (alias) => new RegExp(`^${escapeRegex(alias)}$`, 'i')
  );

  if (hasInstitutionFilter) {
    return {
      $or: [
        { departmentId: { $in: deptIds } },
        { departmentId: null, department: { $in: aliasRegexes } }
      ]
    };
  }

  return {
    $or: [
      { departmentId: { $in: deptIds } },
      { department: { $in: aliasRegexes } },
      { branch: { $in: aliasRegexes } }
    ]
  };
};

/**
 * Unified backend-driven public alumni directory & search service (Phase 3).
 */
const searchPublicAlumni = async (rawQuery = {}) => {
  if (hasNoSqlOperator(rawQuery)) {
    throw new SearchValidationError('Invalid query parameters');
  }

  const q = normalizeText(rawQuery.q);
  const institutionParam = rawQuery.institutionId || rawQuery.institution || '';
  const departmentParam = rawQuery.departmentId || rawQuery.department || '';
  const batchParam = normalizeText(rawQuery.graduationYear || rawQuery.batch);
  const locationParam = normalizeText(rawQuery.city || rawQuery.location);
  const companyParam = normalizeText(rawQuery.company);
  const sectorParam = normalizeText(rawQuery.employmentSector).toUpperCase();
  const mentorshipOnly = String(rawQuery.availableForMentorship || '').toLowerCase() === 'true';
  const referralsOnly = String(rawQuery.availableForReferrals || '').toLowerCase() === 'true';

  const { page, limit, skip } = parsePagination(rawQuery, { defaultLimit: 12, maxLimit: 50 });
  const defaultSortField = q ? 'name' : 'createdAt';
  const defaultSortOrder = q ? 'asc' : 'desc';
  const sortOptions = pickSort(
    rawQuery.sortBy,
    rawQuery.sortOrder,
    ['createdAt', 'name', 'batch', 'passoutYear', 'graduationYear'],
    defaultSortField,
    defaultSortOrder
  );

  const [activeInstitutions, allActiveDepartments] = await Promise.all([
    Institution.find({ isActive: true })
      .select('_id name shortName slug legacyKey establishedYear')
      .sort({ establishedYear: 1, name: 1 })
      .lean(),
    Department.find({ $or: [{ isActive: true }, { isAvailableForRegistration: true }] })
      .select('_id institutionId name shortName slug historicalAliases')
      .sort({ name: 1 })
      .lean()
  ]);

  const { active: hasInstitutionFilter, institution: selectedInstitution } =
    await resolveInstitution(institutionParam, activeInstitutions);

  const andConditions = [publicAlumniFilter()];

  if (hasInstitutionFilter && !selectedInstitution) {
    return {
      data: [],
      pagination: {
        total: 0,
        page,
        limit,
        pages: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: page > 1
      },
      filters: {
        institutions: activeInstitutions.map((i) => ({
          _id: i._id,
          name: i.name,
          shortName: i.shortName,
          slug: i.slug
        })),
        departments: [],
        graduationYears: [],
        companies: [],
        cities: [],
        employmentSectors: []
      }
    };
  }

  if (selectedInstitution) {
    andConditions.push({ institutionId: selectedInstitution._id });
  }

  const scopedDepartments = selectedInstitution
    ? allActiveDepartments.filter(
        (d) => String(d.institutionId) === String(selectedInstitution._id)
      )
    : allActiveDepartments;

  const deptCondition = buildDepartmentCondition(
    departmentParam,
    scopedDepartments,
    Boolean(selectedInstitution)
  );
  if (deptCondition) {
    andConditions.push(deptCondition);
  }

  if (batchParam && batchParam.toLowerCase() !== 'all' && batchParam.toLowerCase() !== 'all batches') {
    const yearNum = Number.parseInt(batchParam, 10);
    const batchOr = [{ batch: batchParam }];
    if (Number.isInteger(yearNum) && String(yearNum) === batchParam) {
      batchOr.push({ passoutYear: yearNum }, { graduationYear: yearNum });
    }
    andConditions.push({ $or: batchOr });
  }

  if (locationParam && locationParam.toLowerCase() !== 'all locations') {
    const locRegex = new RegExp(escapeRegex(locationParam), 'i');
    andConditions.push({
      'privacySettings.showLocation': { $ne: false },
      $or: [{ location: locRegex }, { currentLocation: locRegex }, { currentCity: locRegex }]
    });
  }

  if (companyParam && companyParam.toLowerCase() !== 'all companies') {
    const compRegex = new RegExp(escapeRegex(companyParam), 'i');
    andConditions.push({
      'privacySettings.showCurrentCompany': { $ne: false },
      $or: [{ company: compRegex }, { companyName: compRegex }, { currentCompany: compRegex }]
    });
  }

  if (sectorParam && sectorParam !== 'ALL') {
    if (!EMPLOYMENT_SECTORS.includes(sectorParam)) {
      throw new SearchValidationError('Invalid employmentSector filter');
    }
    andConditions.push({
      $or: [{ employmentSector: sectorParam }, { employmentType: sectorParam }]
    });
  }

  if (mentorshipOnly) {
    andConditions.push({ availableForMentorship: true });
  }

  if (referralsOnly) {
    andConditions.push({ availableForReferrals: true });
  }

  if (q) {
    const qRegex = new RegExp(escapeRegex(q), 'i');
    andConditions.push({
      $or: [
        { name: qRegex },
        { fullName: qRegex },
        { role: qRegex },
        { jobTitle: qRegex },
        { currentDesignation: qRegex },
        { department: qRegex },
        { branch: qRegex },
        { displayHeadline: qRegex },
        { skills: qRegex },
        {
          'privacySettings.showCurrentCompany': { $ne: false },
          company: qRegex
        },
        {
          'privacySettings.showCurrentCompany': { $ne: false },
          companyName: qRegex
        },
        {
          'privacySettings.showCurrentCompany': { $ne: false },
          currentCompany: qRegex
        },
        {
          'privacySettings.showLocation': { $ne: false },
          location: qRegex
        },
        {
          'privacySettings.showLocation': { $ne: false },
          currentLocation: qRegex
        },
        {
          'privacySettings.showLocation': { $ne: false },
          currentCity: qRegex
        }
      ]
    });
  }

  const mongoFilter = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };

  const facetBaseFilter = selectedInstitution
    ? { ...publicAlumniFilter(), institutionId: selectedInstitution._id }
    : publicAlumniFilter();

  const [rawAlumni, total, facetDocs] = await Promise.all([
    Alumni.find(mongoFilter)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .select(PUBLIC_INTERNAL_EXCLUSION)
      .populate('institutionId', 'name shortName slug')
      .populate('departmentId', 'name shortName slug'),
    Alumni.countDocuments(mongoFilter),
    Alumni.find(facetBaseFilter)
      .select('batch company companyName currentCompany location currentLocation currentCity employmentSector employmentType privacySettings')
      .lean()
  ]);

  const sanitizedAlumni = rawAlumni.map((doc) => sanitizePublicAlumni(doc));

  const yearSet = new Set();
  const companyMap = new Map();
  const cityMap = new Map();
  const sectorSet = new Set();

  for (const doc of facetDocs) {
    const batchVal = String(doc.batch || '').trim();
    if (/^\d{4}$/.test(batchVal)) yearSet.add(batchVal);

    const privacy = doc.privacySettings || {};

    if (privacy.showCurrentCompany !== false) {
      const comp = normalizeText(doc.currentCompany || doc.company || doc.companyName || '');
      if (!isIgnorableToken(comp)) {
        const key = comp.toLowerCase();
        if (!companyMap.has(key)) companyMap.set(key, comp);
      }
    }

    if (privacy.showLocation !== false) {
      const loc = normalizeText(doc.currentCity || doc.location || doc.currentLocation || '');
      if (!isIgnorableToken(loc)) {
        const primaryCity = normalizeText(loc.split(/[,•|]/)[0]);
        if (!isIgnorableToken(primaryCity)) {
          const key = primaryCity.toLowerCase();
          if (!cityMap.has(key)) cityMap.set(key, primaryCity);
        }
      }
    }

    const sector = doc.employmentSector || doc.employmentType;
    if (sector && EMPLOYMENT_SECTORS.includes(sector)) {
      sectorSet.add(sector);
    }
  }

  const graduationYears = Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
  const companies = Array.from(companyMap.values()).sort((a, b) => a.localeCompare(b));
  const cities = Array.from(cityMap.values()).sort((a, b) => a.localeCompare(b));
  const employmentSectors = EMPLOYMENT_SECTORS.filter((s) => sectorSet.has(s));

  let filterDepartments;
  if (selectedInstitution) {
    filterDepartments = scopedDepartments.map((d) => ({
      _id: d._id,
      name: d.name,
      slug: d.slug,
      institutionId: d.institutionId
    }));
  } else {
    const bySlug = new Map();
    for (const d of scopedDepartments) {
      if (!bySlug.has(d.slug)) {
        bySlug.set(d.slug, {
          name: d.name,
          slug: d.slug
        });
      }
    }
    filterDepartments = Array.from(bySlug.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

  return {
    data: sanitizedAlumni,
    pagination: {
      total,
      page,
      pages: totalPages,
      totalPages,
      limit,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    },
    filters: {
      institutions: activeInstitutions.map((i) => ({
        _id: i._id,
        name: i.name,
        shortName: i.shortName,
        slug: i.slug
      })),
      departments: filterDepartments,
      graduationYears,
      companies,
      cities,
      employmentSectors
    }
  };
};

module.exports = {
  SearchValidationError,
  searchPublicAlumni
};
