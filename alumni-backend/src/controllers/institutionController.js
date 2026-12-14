const Institution = require('../models/Institution');
const Department = require('../models/Department');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

const PUBLIC_INSTITUTION_FIELDS =
  'name shortName slug legacyKey institutionCode logo establishedYear description address district state postalCode contactEmail contactPhone officeHours website googleMapsUrl socialLinks isActive';

const PUBLIC_DEPARTMENT_FIELDS =
  'institutionId name shortName slug departmentCode description courseType courseDuration establishedYear intake isActive isAvailableForRegistration';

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
      .select(PUBLIC_INSTITUTION_FIELDS);

    if (!institution) {
      return sendError(res, 'Institution not found', HTTP_STATUS.NOT_FOUND);
    }

    return sendSuccess(res, institution);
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
      .sort({ name: 1 });

    return sendSuccess(res, departments);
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
      .select(PUBLIC_INSTITUTION_FIELDS);

    if (!institution) {
      return sendError(res, 'Institution not found', HTTP_STATUS.NOT_FOUND);
    }

    const department = await Department.findOne({
      institutionId: institution._id,
      slug: deptSlug
    }).select(PUBLIC_DEPARTMENT_FIELDS);

    if (!department) {
      return sendError(
        res,
        'Department not found for the selected institution',
        HTTP_STATUS.NOT_FOUND
      );
    }

    return sendSuccess(res, {
      institution,
      department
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
