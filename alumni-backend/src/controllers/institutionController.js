const Institution = require('../models/Institution');
const Department = require('../models/Department');
const Alumni = require('../models/Alumni');
const GalleryItem = require('../models/GalleryItem');
const { publicAlumniFilter } = require('../services/visibility');
const { normalizeAliasKey } = require('../seeds/institutions');
const { escapeRegex } = require('../utils/query');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

const PUBLIC_INSTITUTION_FIELDS = [
  'name',
  'shortName',
  'slug',
  'legacyKey',
  'institutionCode',
  'institutionType',
  'heroTagline',
  'logo',
  'establishedYear',
  'description',
  'history',
  'principalDetails',
  'affiliation',
  'approvalDetails',
  'address',
  'locationLabel',
  'addressNote',
  'district',
  'state',
  'postalCode',
  'contactEmail',
  'contactPhone',
  'officeHours',
  'website',
  'googleMapsUrl',
  'socialLinks',
  'reportedFacultyStaffCount',
  'coreDepartmentCount',
  'publishedSeatIntake',
  'campusImages',
  'facilities',
  'milestones',
  'verification',
  'isActive'
].join(' ');

const PUBLIC_DEPARTMENT_FIELDS = [
  'institutionId',
  'name',
  'shortName',
  'slug',
  'departmentCode',
  'regularProgramCode',
  'lateralProgramCode',
  'programCodeSourceLabel',
  'description',
  'courseType',
  'courseDuration',
  'establishedYear',
  'introducedYear',
  'intake',
  'regularIntake',
  'lateralIntake',
  'totalIntake',
  'admissionStatus',
  'admissionStatusNote',
  'hodConfirmationStatus',
  'headOfDepartment',
  'faculty',
  'laboratories',
  'historicalAliases',
  'verification',
  'isActive',
  'isAvailableForRegistration'
].join(' ');

const ADMISSION_SORT_ORDER = {
  ACTIVE: 0,
  UNCONFIRMED: 1,
  HISTORICAL: 2
};

const sortDepartmentsByStatusAndName = (depts) =>
  [...depts].sort((a, b) => {
    const orderA = ADMISSION_SORT_ORDER[a.admissionStatus] ?? 0;
    const orderB = ADMISSION_SORT_ORDER[b.admissionStatus] ?? 0;
    if (orderA !== orderB) return orderA - orderB;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });

const buildDeptAliasRegexes = (dept) => {
  const aliasSet = new Set();
  for (const token of [dept.name, dept.shortName, dept.slug, ...(dept.historicalAliases || [])]) {
    if (token && String(token).trim()) {
      aliasSet.add(String(token).trim());
    }
  }
  return Array.from(aliasSet).map((alias) => new RegExp(`^${escapeRegex(alias)}$`, 'i'));
};

/**
 * GET /api/institutions
 */
const listInstitutions = async (req, res) => {
  try {
    const institutions = await Institution.find({ isActive: true })
      .select(PUBLIC_INSTITUTION_FIELDS)
      .sort({ establishedYear: 1, name: 1 });

    return sendSuccess(res, institutions);
  } catch (error) {
    console.error('Error listing institutions:', error);
    return sendError(res, 'Failed to fetch institutions', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/institutions/:slug
 */
const getInstitutionBySlug = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const institution = await Institution.findOne({ slug, isActive: true })
      .select(PUBLIC_INSTITUTION_FIELDS)
      .lean();

    if (!institution) {
      return sendError(res, 'Institution not found', HTTP_STATUS.NOT_FOUND);
    }

    const basePublic = publicAlumniFilter();

    const [
      rawDepartments,
      campusGallery,
      campusAlumniCount,
      unassignedLegacyAlumniCount,
      deptCountsById,
      deptAliasCounts
    ] = await Promise.all([
      Department.find({ institutionId: institution._id, isActive: true })
        .select(PUBLIC_DEPARTMENT_FIELDS)
        .lean(),
      GalleryItem.find({
        institutionId: institution._id,
        publicationStatus: 'PUBLISHED'
      })
        .select('title caption imageUrl category eventDate displayOrder institutionId')
        .sort({ displayOrder: 1, createdAt: -1 })
        .lean(),
      Alumni.countDocuments({
        ...basePublic,
        institutionId: institution._id
      }),
      Alumni.countDocuments({
        ...basePublic,
        $or: [{ institutionId: null }, { institutionId: { $exists: false } }]
      }),
      Alumni.aggregate([
        {
          $match: {
            ...basePublic,
            institutionId: institution._id,
            departmentId: { $ne: null }
          }
        },
        {
          $group: {
            _id: '$departmentId',
            count: { $sum: 1 }
          }
        }
      ]),
      Alumni.find({
        ...basePublic,
        institutionId: institution._id,
        $or: [{ departmentId: null }, { departmentId: { $exists: false } }]
      })
        .select('department branch')
        .lean()
    ]);

    const countByDeptId = new Map(
      deptCountsById.map((row) => [String(row._id), row.count])
    );

    const aliasToDeptId = new Map();
    for (const dept of rawDepartments) {
      for (const token of [
        dept.name,
        dept.shortName,
        dept.slug,
        dept.departmentCode,
        ...(dept.historicalAliases || [])
      ]) {
        const key = normalizeAliasKey(token);
        if (key) aliasToDeptId.set(key, String(dept._id));
      }
    }

    for (const rec of deptAliasCounts) {
      const rawName = rec.department || rec.branch || '';
      const matchedId = aliasToDeptId.get(normalizeAliasKey(rawName));
      if (matchedId) {
        countByDeptId.set(matchedId, (countByDeptId.get(matchedId) || 0) + 1);
      }
    }

    const enrichedDepartments = sortDepartmentsByStatusAndName(rawDepartments).map((dept) => {
      const { historicalAliases, ...publicDept } = dept;
      return {
        ...publicDept,
        publishedAlumniCount: countByDeptId.get(String(dept._id)) || 0
      };
    });

    return sendSuccess(res, {
      ...institution,
      departments: enrichedDepartments,
      campusGallery,
      metrics: {
        publishedAlumniCount: campusAlumniCount,
        unassignedLegacyAlumniCount
      }
    });
  } catch (error) {
    console.error('Error fetching institution:', error);
    return sendError(res, 'Failed to fetch institution', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/institutions/:slug/departments
 */
const getInstitutionDepartments = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const institution = await Institution.findOne({ slug, isActive: true })
      .select('_id name shortName slug establishedYear');

    if (!institution) {
      return sendError(res, 'Institution not found', HTTP_STATUS.NOT_FOUND);
    }

    const forRegistration = req.query.forRegistration === 'true';
    const deptFilter = { institutionId: institution._id };

    if (forRegistration) {
      // Historical departments that no longer take new admissions can still be available for alumni registration
      deptFilter.isAvailableForRegistration = true;
    } else {
      deptFilter.isActive = true;
    }

    const departments = await Department.find(deptFilter)
      .select(PUBLIC_DEPARTMENT_FIELDS)
      .lean();

    const cleaned = sortDepartmentsByStatusAndName(departments).map(
      ({ historicalAliases, ...rest }) => rest
    );

    return sendSuccess(res, cleaned);
  } catch (error) {
    console.error('Error fetching institution departments:', error);
    return sendError(res, 'Failed to fetch departments', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/institutions/:slug/departments/:deptSlug
 */
const getInstitutionDepartmentDetail = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const deptSlug = String(req.params.deptSlug || '').trim().toLowerCase();

    const institution = await Institution.findOne({ slug, isActive: true })
      .select(PUBLIC_INSTITUTION_FIELDS)
      .lean();

    if (!institution) {
      return sendError(res, 'Institution not found', HTTP_STATUS.NOT_FOUND);
    }

    const department = await Department.findOne({
      institutionId: institution._id,
      slug: deptSlug
    })
      .select(PUBLIC_DEPARTMENT_FIELDS)
      .lean();

    if (!department) {
      return sendError(
        res,
        'Department not found for the selected institution',
        HTTP_STATUS.NOT_FOUND
      );
    }

    const basePublic = publicAlumniFilter();
    const aliasRegexes = buildDeptAliasRegexes(department);

    const [rawSiblings, publishedAlumniCount, unassignedDepartmentAlumniCount] =
      await Promise.all([
        Department.find({ institutionId: institution._id, isActive: true })
          .select('institutionId name shortName slug courseType admissionStatus')
          .lean(),
        Alumni.countDocuments({
          ...basePublic,
          institutionId: institution._id,
          $or: [
            { departmentId: department._id },
            {
              $and: [
                { $or: [{ departmentId: null }, { departmentId: { $exists: false } }] },
                { $or: [{ department: { $in: aliasRegexes } }, { branch: { $in: aliasRegexes } }] }
              ]
            }
          ]
        }),
        Alumni.countDocuments({
          ...basePublic,
          $or: [{ institutionId: null }, { institutionId: { $exists: false } }],
          $and: [
            { $or: [{ department: { $in: aliasRegexes } }, { branch: { $in: aliasRegexes } }] }
          ]
        })
      ]);

    const { historicalAliases, ...publicDepartment } = department;

    return sendSuccess(res, {
      institution,
      department: publicDepartment,
      siblingDepartments: sortDepartmentsByStatusAndName(rawSiblings),
      metrics: {
        publishedAlumniCount,
        unassignedDepartmentAlumniCount
      }
    });
  } catch (error) {
    console.error('Error fetching department detail:', error);
    return sendError(res, 'Failed to fetch department detail', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  listInstitutions,
  getInstitutionBySlug,
  getInstitutionDepartments,
  getInstitutionDepartmentDetail
};
