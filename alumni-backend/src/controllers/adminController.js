const jwt = require('jsonwebtoken');
const Joi = require('joi');
const xlsx = require('xlsx');
const Admin = require('../models/Admin');
const { normalizeAdminRole, ADMIN_ROLES } = require('../models/Admin');
const Alumni = require('../models/Alumni');
const { EMPLOYMENT_SECTORS, VISIBILITY_STATUSES } = require('../models/Alumni');
const Institution = require('../models/Institution');
const Department = require('../models/Department');
const ActivityLog = require('../models/ActivityLog');
const { adminLoginSchema } = require('../middleware/validate');
const { canAccessInstitution, resolveAdminInstitutionFilter } = require('../middleware/rbac');
const { transitionApplicationStatus, WorkflowError } = require('../services/approvalWorkflow');
const { logAuditEvent } = require('../services/auditLogger');
const { normalizePhone } = require('../utils/phone');
const { escapeRegex, normalizeText, parsePagination, pickSort } = require('../utils/query');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS, ERROR_MESSAGES, ALUMNI_STATUS } = require('../constants');
const { uploadToCloudinary } = require('../config/cloudinary');

const GOVT_KEYWORDS = [
  'pwd', 'uppwd', 'railway', 'loco pilot', 'uppcl', 'cpwd',
  'coal india', 'ccl', 'drdo', 'isro', 'pgcil', 'hal', 'police', 'govt', 'government'
];

function sanitizeString(val) {
  if (!val) return '';
  const str = String(val).trim();
  const lower = str.toLowerCase();
  if (['nan', 'null', 'na', 'n/a', 'none', 'no', '-', '.'].includes(lower)) {
    return '';
  }
  return str;
}

function formatGoogleDriveUrl(url) {
  if (!url) return '';
  if (url.includes('lh3.googleusercontent.com')) return url;

  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://lh3.googleusercontent.com/d/${match[1]}`;
  }
  return url;
}

/**
 * Admin login (Phase 16 RBAC-aware)
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body || {};

    const { error } = adminLoginSchema.validate({ username, password });
    if (error) {
      return sendError(res, error.details[0].message, HTTP_STATUS.BAD_REQUEST);
    }

    const admin = await Admin.findOne({ username }).select('+password');
    if (!admin) {
      return sendError(res, ERROR_MESSAGES.INVALID_CREDENTIALS, HTTP_STATUS.UNAUTHORIZED);
    }

    if (admin.isActive === false) {
      return sendError(res, 'Administrator account is deactivated.', HTTP_STATUS.FORBIDDEN);
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return sendError(res, ERROR_MESSAGES.INVALID_CREDENTIALS, HTTP_STATUS.UNAUTHORIZED);
    }

    await Admin.updateOne({ _id: admin._id }, { lastLogin: new Date() });

    const assignedInstitutionIds = (admin.assignedInstitutionIds || []).map((id) => String(id));
    const normalizedRole = normalizeAdminRole(admin.role, assignedInstitutionIds);

    const token = jwt.sign(
      { id: admin._id, role: normalizedRole },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return sendSuccess(res, {
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        normalizedRole,
        assignedInstitutionIds
      }
    }, HTTP_STATUS.OK, 'Login successful');
  } catch (error) {
    console.error('Login error:', error);
    return sendError(res, ERROR_MESSAGES.LOGIN_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Verify admin token
 */
const verifyToken = (req, res) => {
  return sendSuccess(res, {
    valid: true,
    admin: req.admin
  });
};

/**
 * Legacy /api/admin/stats (preserved compatibility, now RBAC-scoped & without 10-batch limit)
 */
const getAdminStats = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for the requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const baseFilter = scope.filter;

    const [
      totalApproved,
      totalPending,
      totalRejected,
      recentSubmissions,
      batchStats,
      departmentStats
    ] = await Promise.all([
      Alumni.countDocuments({ ...baseFilter, status: ALUMNI_STATUS.APPROVED }),
      Alumni.countDocuments({ ...baseFilter, status: ALUMNI_STATUS.PENDING }),
      Alumni.countDocuments({ ...baseFilter, status: ALUMNI_STATUS.REJECTED }),
      Alumni.find({ ...baseFilter, status: ALUMNI_STATUS.PENDING })
        .sort({ submittedAt: -1 })
        .limit(5)
        .select('name email batch department submittedAt approvalStatus profilePhoto photo photoUrl'),
      Alumni.aggregate([
        { $match: { ...baseFilter, status: ALUMNI_STATUS.APPROVED } },
        { $group: { _id: '$batch', count: { $sum: 1 } } },
        { $sort: { _id: -1 } }
      ]),
      Alumni.aggregate([
        { $match: { ...baseFilter, status: ALUMNI_STATUS.APPROVED } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    return sendSuccess(res, {
      totalApproved,
      totalPending,
      totalRejected,
      total: totalApproved + totalPending + totalRejected,
      recentSubmissions,
      batchStats: batchStats.map((b) => ({ batch: b._id, count: b.count })),
      departmentStats: departmentStats.map((d) => ({ department: d._id, count: d.count }))
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return sendError(res, 'Failed to fetch statistics', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Phase 7.1 Extended Dashboard Statistics with institution filtering & RBAC
 */
const getDashboardStats = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for the requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const baseFilter = scope.filter;
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [
      totalApplications,
      approvedAlumni,
      pendingApprovals,
      underReview,
      correctionRequests,
      rejectedApplications,
      publishedAlumni,
      incompleteProfiles,
      unassignedInstitutions,
      monthlyRegistrations,
      dupEmailGroups,
      recentSubmissions
    ] = await Promise.all([
      Alumni.countDocuments(baseFilter),
      Alumni.countDocuments({ ...baseFilter, status: ALUMNI_STATUS.APPROVED }),
      Alumni.countDocuments({
        ...baseFilter,
        $or: [{ approvalStatus: 'PENDING' }, { status: ALUMNI_STATUS.PENDING, approvalStatus: { $exists: false } }]
      }),
      Alumni.countDocuments({ ...baseFilter, approvalStatus: 'UNDER_REVIEW' }),
      Alumni.countDocuments({ ...baseFilter, approvalStatus: 'CORRECTION_REQUIRED' }),
      Alumni.countDocuments({ ...baseFilter, status: ALUMNI_STATUS.REJECTED }),
      Alumni.countDocuments({
        ...baseFilter,
        status: ALUMNI_STATUS.APPROVED,
        visibilityStatus: { $nin: ['HIDDEN', 'ARCHIVED'] }
      }),
      Alumni.countDocuments({
        ...baseFilter,
        $or: [
          { phone: { $in: ['', null] } },
          { institutionId: null },
          { company: { $in: ['', null] }, currentCompany: { $in: ['', null] } }
        ]
      }),
      req.admin.normalizedRole === ADMIN_ROLES.SUPER_ADMIN
        ? Alumni.countDocuments({ institutionId: null })
        : Promise.resolve(0),
      Alumni.aggregate([
        { $match: { ...baseFilter, createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      Alumni.aggregate([
        { $match: { ...baseFilter, phone: { $nin: ['', null] } } },
        { $group: { _id: '$phone', count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $count: 'groups' }
      ]),
      Alumni.find({ ...baseFilter, status: ALUMNI_STATUS.PENDING })
        .sort({ submittedAt: -1 })
        .limit(6)
        .select('name email batch department approvalStatus submittedAt profilePhoto photo photoUrl')
    ]);

    return sendSuccess(res, {
      totalApplications,
      approvedAlumni,
      pendingApprovals,
      underReview,
      correctionRequests,
      rejectedApplications,
      publishedAlumni,
      incompleteProfiles,
      potentialDuplicates: dupEmailGroups[0]?.groups || 0,
      unassignedInstitutions,
      monthlyRegistrations: monthlyRegistrations.map((m) => ({
        month: m._id,
        count: m.count
      })),
      recentSubmissions
    });
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    return sendError(res, 'Failed to fetch dashboard statistics', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Get pending alumni submissions (RBAC-scoped)
 */
const getPendingAlumni = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for the requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 100 });
    const filter = { ...scope.filter, status: ALUMNI_STATUS.PENDING };

    const [alumni, total] = await Promise.all([
      Alumni.find(filter)
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('institutionId', 'name shortName slug')
        .populate('departmentId', 'name shortName slug'),
      Alumni.countDocuments(filter)
    ]);

    return sendSuccess(res, alumni, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit
    });
  } catch (error) {
    console.error('Error fetching pending:', error);
    return sendError(res, 'Failed to fetch pending submissions', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Shared filter builder for Admin Alumni Management (Phase 7.2 & Phase 8 Export)
 */
const buildAdminAlumniQuery = (admin, rawQuery = {}) => {
  const scope = resolveAdminInstitutionFilter(admin, rawQuery.institutionId);
  if (!scope.allowed) {
    return { allowed: false, filter: null };
  }

  const andConditions = [];
  if (Object.keys(scope.filter).length > 0) {
    andConditions.push(scope.filter);
  }

  if (typeof rawQuery.departmentId === 'string' && /^[0-9a-fA-F]{24}$/.test(rawQuery.departmentId)) {
    andConditions.push({ departmentId: rawQuery.departmentId });
  } else if (
    typeof rawQuery.department === 'string' &&
    rawQuery.department.trim() &&
    rawQuery.department !== 'All Departments'
  ) {
    andConditions.push({ department: new RegExp(`^${escapeRegex(rawQuery.department.trim())}$`, 'i') });
  }

  const batchVal = normalizeText(rawQuery.graduationYear || rawQuery.batch);
  if (batchVal && batchVal !== 'All Batches') {
    andConditions.push({ batch: batchVal });
  }

  if (typeof rawQuery.approvalStatus === 'string' && rawQuery.approvalStatus.trim() && rawQuery.approvalStatus !== 'all') {
    const upper = rawQuery.approvalStatus.trim().toUpperCase();
    if (upper === 'APPROVED') andConditions.push({ status: 'approved' });
    else if (upper === 'REJECTED') andConditions.push({ status: 'rejected' });
    else if (upper === 'PENDING') {
      andConditions.push({
        $or: [{ approvalStatus: 'PENDING' }, { status: 'pending', approvalStatus: { $exists: false } }]
      });
    } else {
      andConditions.push({ approvalStatus: upper });
    }
  } else if (typeof rawQuery.status === 'string' && rawQuery.status !== 'all') {
    andConditions.push({ status: rawQuery.status.toLowerCase() });
  }

  if (typeof rawQuery.visibilityStatus === 'string' && rawQuery.visibilityStatus.trim() && rawQuery.visibilityStatus !== 'all') {
    const vis = rawQuery.visibilityStatus.trim().toUpperCase();
    if (vis === 'PUBLISHED') {
      andConditions.push({ visibilityStatus: { $nin: ['HIDDEN', 'ARCHIVED'] } });
    } else {
      andConditions.push({ visibilityStatus: vis });
    }
  }

  if (typeof rawQuery.registrationSource === 'string' && rawQuery.registrationSource.trim() && rawQuery.registrationSource !== 'all') {
    andConditions.push({ registrationSource: rawQuery.registrationSource.trim().toUpperCase() });
  }

  if (typeof rawQuery.employmentSector === 'string' && rawQuery.employmentSector.trim() && rawQuery.employmentSector !== 'all') {
    const sec = rawQuery.employmentSector.trim().toUpperCase();
    andConditions.push({ $or: [{ employmentSector: sec }, { employmentType: sec }] });
  }

  if (rawQuery.completeness === 'incomplete') {
    andConditions.push({
      $or: [
        { phone: { $in: ['', null] } },
        { institutionId: null },
        { company: { $in: ['', null] }, currentCompany: { $in: ['', null] } }
      ]
    });
  } else if (rawQuery.completeness === 'complete') {
    andConditions.push({
      phone: { $nin: ['', null] },
      institutionId: { $ne: null }
    });
  }

  if (rawQuery.dateFrom || rawQuery.dateTo) {
    const range = {};
    if (rawQuery.dateFrom && !Number.isNaN(Date.parse(rawQuery.dateFrom))) {
      range.$gte = new Date(rawQuery.dateFrom);
    }
    if (rawQuery.dateTo && !Number.isNaN(Date.parse(rawQuery.dateTo))) {
      const end = new Date(rawQuery.dateTo);
      end.setHours(23, 59, 59, 999);
      range.$lte = end;
    }
    if (Object.keys(range).length > 0) {
      andConditions.push({ createdAt: range });
    }
  }

  if (rawQuery.isFeatured === 'true' || rawQuery.isFeatured === true) {
    andConditions.push({ isFeatured: true });
  } else if (rawQuery.isFeatured === 'false' || rawQuery.isFeatured === false) {
    andConditions.push({ isFeatured: { $ne: true } });
  }

  const q = normalizeText(rawQuery.q);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    andConditions.push({
      $or: [
        { name: rx },
        { email: rx },
        { phone: rx },
        { batch: rx },
        { company: rx },
        { currentCompany: rx },
        { role: rx },
        { currentDesignation: rx },
        { department: rx },
        { publicId: rx },
        { enrollmentNumber: rx }
      ]
    });
  }

  const filter =
    andConditions.length === 0
      ? {}
      : andConditions.length === 1
        ? andConditions[0]
        : { $and: andConditions };

  return { allowed: true, filter };
};

/**
 * Legacy /api/admin/all (preserved for existing dashboard, now RBAC-scoped)
 */
const getAllAlumni = async (req, res) => {
  try {
    const built = buildAdminAlumniQuery(req.admin, req.query);
    if (!built.allowed) {
      return sendError(res, 'Forbidden for the requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const { page, limit } = req.query;
    const pageNum = parseInt(page, 10) || 1;
    const isLimitAll = !limit || limit === 'all' || limit === '0';
    const limitNum = isLimitAll ? 0 : Math.min(parseInt(limit, 10) || 20, 200);

    let alumniQuery = Alumni.find(built.filter)
      .sort({ createdAt: -1 })
      .populate('institutionId', 'name shortName slug')
      .populate('departmentId', 'name shortName slug');

    if (limitNum > 0) {
      const skip = (pageNum - 1) * limitNum;
      alumniQuery = alumniQuery.skip(skip).limit(limitNum);
    }

    const [alumni, total] = await Promise.all([
      alumniQuery,
      Alumni.countDocuments(built.filter)
    ]);

    return sendSuccess(res, alumni, HTTP_STATUS.OK, null, {
      total,
      page: pageNum,
      pages: limitNum > 0 ? Math.ceil(total / limitNum) : 1,
      limit: limitNum > 0 ? limitNum : total
    });
  } catch (error) {
    console.error('Error fetching all alumni:', error);
    return sendError(res, ERROR_MESSAGES.FETCH_ALUMNI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Phase 7.2 Backend-Driven Paginated Admin Alumni Directory
 */
const listAlumniAdmin = async (req, res) => {
  try {
    const built = buildAdminAlumniQuery(req.admin, req.query);
    if (!built.allowed) {
      return sendError(res, 'Forbidden for the requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
    const sortOptions = pickSort(
      req.query.sortBy,
      req.query.sortOrder,
      ['createdAt', 'name', 'batch', 'passoutYear', 'submittedAt', 'featuredOrder'],
      'createdAt',
      'desc'
    );

    const [alumni, total] = await Promise.all([
      Alumni.find(built.filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('institutionId', 'name shortName slug')
        .populate('departmentId', 'name shortName slug'),
      Alumni.countDocuments(built.filter)
    ]);

    return sendSuccess(res, alumni, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: total > 0 ? Math.ceil(total / limit) : 0,
      limit
    });
  } catch (err) {
    console.error('Error listing admin alumni:', err);
    return sendError(res, ERROR_MESSAGES.FETCH_ALUMNI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const adminCreateAlumniSchema = Joi.object({
  firstName: Joi.string().trim().min(1).max(50).optional(),
  lastName: Joi.string().trim().min(1).max(50).optional(),
  name: Joi.string().trim().min(2).max(120).optional(),
  email: Joi.string().trim().email().required(),
  phone: Joi.string().trim().allow('', null).max(30).optional(),
  countryCode: Joi.string().trim().allow('', null).optional(),
  institutionId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
  departmentId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
  batch: Joi.string().trim().pattern(/^\d{4}$/).required(),
  enrollmentNumber: Joi.string().trim().allow('', null).max(60).optional(),
  role: Joi.string().trim().allow('', null).max(120).optional(),
  company: Joi.string().trim().allow('', null).max(200).optional(),
  employmentSector: Joi.string().valid(...EMPLOYMENT_SECTORS, '', null).optional(),
  location: Joi.string().trim().allow('', null).max(150).optional(),
  linkedin: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).optional(),
  bio: Joi.string().trim().allow('', null).max(1000).optional(),
  autoApprove: Joi.boolean().default(true)
});

/**
 * POST /api/admin/alumni - Admin-created alumni profile
 */
const createAlumniAdmin = async (req, res) => {
  try {
    const { error, value } = adminCreateAlumniSchema.validate(req.body || {}, {
      abortEarly: false,
      stripUnknown: true
    });
    if (error) {
      return sendError(
        res,
        ERROR_MESSAGES.VALIDATION_FAILED,
        HTTP_STATUS.BAD_REQUEST,
        error.details.map((d) => ({ field: d.path.join('.'), message: d.message }))
      );
    }

    if (!canAccessInstitution(req.admin, value.institutionId)) {
      return sendError(res, 'Forbidden for the selected institution', HTTP_STATUS.FORBIDDEN);
    }

    const [institution, departmentDoc] = await Promise.all([
      Institution.findById(value.institutionId),
      Department.findOne({ _id: value.departmentId, institutionId: value.institutionId })
    ]);

    if (!institution || !departmentDoc) {
      return sendError(res, 'Invalid institution or department mapping', HTTP_STATUS.BAD_REQUEST);
    }

    const phoneCheck = normalizePhone(value.phone, value.countryCode || '+91');
    if (!phoneCheck.valid) {
      return sendError(res, phoneCheck.error || 'Invalid phone number', HTTP_STATUS.BAD_REQUEST);
    }

    const existing = await Alumni.findOne({ email: value.email.toLowerCase() });
    if (existing) {
      return sendError(res, ERROR_MESSAGES.EMAIL_EXISTS, HTTP_STATUS.CONFLICT);
    }

    const fullName =
      value.name || `${value.firstName || ''} ${value.lastName || ''}`.trim();
    if (!fullName) {
      return sendError(res, 'Name is required', HTTP_STATUS.BAD_REQUEST);
    }

    const yearNum = Number.parseInt(value.batch, 10);
    const approved = Boolean(value.autoApprove);

    const created = await Alumni.create({
      firstName: value.firstName || fullName.split(' ')[0],
      lastName: value.lastName || fullName.split(' ').slice(1).join(' '),
      name: fullName,
      email: value.email.toLowerCase(),
      phone: phoneCheck.e164,
      institutionId: institution._id,
      departmentId: departmentDoc._id,
      enrollmentNumber: value.enrollmentNumber || '',
      batch: String(yearNum),
      passoutYear: yearNum,
      graduationYear: yearNum,
      department: departmentDoc.name,
      branch: departmentDoc.name,
      role: value.role || '',
      company: value.company || '',
      employmentSector: value.employmentSector || null,
      location: value.location || '',
      linkedin: value.linkedin || '',
      bio: value.bio || '',
      biography: value.bio || '',
      registrationSource: 'ADMIN_CREATED',
      status: approved ? ALUMNI_STATUS.APPROVED : ALUMNI_STATUS.PENDING,
      approvalStatus: approved ? 'APPROVED' : 'PENDING',
      approvedAt: approved ? new Date() : undefined,
      approvedBy: approved ? req.admin.id : undefined
    });

    await logAuditEvent({
      req,
      action: 'PROFILE_CREATED',
      entityType: 'Alumni',
      entityId: created._id,
      institutionId: institution._id,
      summary: `${req.admin.username} created alumni record for ${created.name}`
    });

    return sendSuccess(res, created, HTTP_STATUS.CREATED, 'Alumni profile created');
  } catch (err) {
    console.error('Error creating admin alumni:', err);
    return sendError(res, 'Failed to create alumni record', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Phase 6 Review Decision Endpoint
 */
const reviewAlumni = async (req, res) => {
  try {
    const { toStatus, reason, expectedStatus } = req.body || {};
    const updated = await transitionApplicationStatus({
      alumniId: req.params.id,
      toStatus,
      reason,
      expectedStatus,
      admin: req.admin,
      req
    });

    return sendSuccess(res, updated, HTTP_STATUS.OK, `Application updated to ${updated.approvalStatus}`);
  } catch (err) {
    if (err instanceof WorkflowError) {
      return sendError(res, err.message, err.statusCode);
    }
    console.error('Error reviewing alumni:', err);
    return sendError(res, ERROR_MESSAGES.APPROVE_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Legacy Approve Endpoint -> delegates to Phase 6 state machine
 */
const approveAlumni = async (req, res) => {
  try {
    const updated = await transitionApplicationStatus({
      alumniId: req.params.id,
      toStatus: 'APPROVED',
      expectedStatus: req.body?.expectedStatus || null,
      admin: req.admin,
      req
    });

    return sendSuccess(res, updated, HTTP_STATUS.OK, 'Alumni approved successfully');
  } catch (error) {
    if (error instanceof WorkflowError) {
      return sendError(res, error.message, error.statusCode);
    }
    console.error('Error approving alumni:', error);
    return sendError(res, ERROR_MESSAGES.APPROVE_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Legacy Reject Endpoint -> delegates to Phase 6 state machine
 */
const rejectAlumni = async (req, res) => {
  try {
    const updated = await transitionApplicationStatus({
      alumniId: req.params.id,
      toStatus: 'REJECTED',
      reason: req.body?.reason,
      expectedStatus: req.body?.expectedStatus || null,
      admin: req.admin,
      req
    });

    return sendSuccess(res, updated, HTTP_STATUS.OK, 'Alumni rejected');
  } catch (error) {
    if (error instanceof WorkflowError) {
      return sendError(res, error.message, error.statusCode);
    }
    console.error('Error rejecting alumni:', error);
    return sendError(res, ERROR_MESSAGES.REJECT_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Strict field-allowlisted Admin Update (prevents Phase 19 mass assignment)
 */
const adminUpdateSchema = Joi.object({
  firstName: Joi.string().trim().max(50).optional(),
  lastName: Joi.string().trim().max(50).optional(),
  name: Joi.string().trim().min(1).max(120).optional(),
  phone: Joi.string().trim().allow('', null).max(30).optional(),
  institutionId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow(null).optional(),
  departmentId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow(null).optional(),
  batch: Joi.string().trim().pattern(/^\d{4}$/).optional(),
  enrollmentNumber: Joi.string().trim().allow('', null).max(60).optional(),
  role: Joi.string().trim().allow('', null).max(120).optional(),
  company: Joi.string().trim().allow('', null).max(200).optional(),
  employmentSector: Joi.string().valid(...EMPLOYMENT_SECTORS, '', null).optional(),
  location: Joi.string().trim().allow('', null).max(150).optional(),
  linkedin: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).optional(),
  githubUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).optional(),
  portfolioUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).optional(),
  bio: Joi.string().trim().allow('', null).max(1000).optional(),
  displayHeadline: Joi.string().trim().allow('', null).max(200).optional(),
  skills: Joi.array().items(Joi.string().trim().max(60)).optional(),
  availableForMentorship: Joi.boolean().optional(),
  availableForReferrals: Joi.boolean().optional(),
  availableForGuestLecture: Joi.boolean().optional(),
  allowContactRequests: Joi.boolean().optional(),
  clearPhoto: Joi.boolean().optional(),
  isFeatured: Joi.boolean().optional(),
  featuredOrder: Joi.number().integer().min(0).max(9999).optional()
});

const updateAlumni = async (req, res) => {
  try {
    const alumni = await Alumni.findById(req.params.id);
    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    if (!canAccessInstitution(req.admin, alumni.institutionId)) {
      return sendError(res, 'Forbidden for this institution record', HTTP_STATUS.FORBIDDEN);
    }

    const { error, value } = adminUpdateSchema.validate(req.body || {}, {
      abortEarly: false,
      stripUnknown: true // Strips any unauthorized status/role/approvedBy mass-assignment attempts
    });

    if (error) {
      return sendError(
        res,
        ERROR_MESSAGES.VALIDATION_FAILED,
        HTTP_STATUS.BAD_REQUEST,
        error.details.map((d) => ({ field: d.path.join('.'), message: d.message }))
      );
    }

    if (value.institutionId && !canAccessInstitution(req.admin, value.institutionId)) {
      return sendError(res, 'Forbidden target institution', HTTP_STATUS.FORBIDDEN);
    }

    if (value.institutionId && value.departmentId) {
      const dept = await Department.findOne({
        _id: value.departmentId,
        institutionId: value.institutionId
      });
      if (!dept) {
        return sendError(res, 'Department does not belong to selected institution', HTTP_STATUS.BAD_REQUEST);
      }
      alumni.department = dept.name;
      alumni.branch = dept.name;
    }

    if (value.phone !== undefined) {
      const phoneCheck = normalizePhone(value.phone, '+91');
      if (!phoneCheck.valid) {
        return sendError(res, phoneCheck.error || 'Invalid phone', HTTP_STATUS.BAD_REQUEST);
      }
      alumni.phone = phoneCheck.e164;
      alumni.mobile = phoneCheck.e164;
    }

    if (value.name !== undefined) {
      alumni.name = value.name;
      alumni.fullName = value.name;
    }
    if (value.firstName !== undefined) alumni.firstName = value.firstName;
    if (value.lastName !== undefined) alumni.lastName = value.lastName;
    if (value.institutionId !== undefined) alumni.institutionId = value.institutionId;
    if (value.departmentId !== undefined) alumni.departmentId = value.departmentId;
    if (value.batch !== undefined) {
      alumni.batch = value.batch;
      alumni.passoutYear = Number(value.batch);
      alumni.graduationYear = Number(value.batch);
    }
    if (value.enrollmentNumber !== undefined) alumni.enrollmentNumber = value.enrollmentNumber || '';
    if (value.role !== undefined) {
      alumni.role = value.role || '';
      alumni.jobTitle = value.role || '';
      alumni.currentDesignation = value.role || '';
    }
    if (value.company !== undefined) {
      alumni.company = value.company || '';
      alumni.companyName = value.company || '';
      alumni.currentCompany = value.company || '';
    }
    if (value.employmentSector !== undefined) {
      alumni.employmentSector = value.employmentSector || null;
      alumni.employmentType = value.employmentSector || null;
    }
    if (value.location !== undefined) {
      alumni.location = value.location || '';
      alumni.currentLocation = value.location || '';
      alumni.currentCity = value.location || '';
    }
    if (value.linkedin !== undefined) {
      alumni.linkedin = value.linkedin || '';
      alumni.linkedinProfile = value.linkedin || '';
      alumni.linkedInUrl = value.linkedin || '';
    }
    if (value.githubUrl !== undefined) alumni.githubUrl = value.githubUrl || '';
    if (value.portfolioUrl !== undefined) alumni.portfolioUrl = value.portfolioUrl || '';
    if (value.bio !== undefined) {
      alumni.bio = value.bio || '';
      alumni.biography = value.bio || '';
    }
    if (value.displayHeadline !== undefined) alumni.displayHeadline = value.displayHeadline || '';
    if (value.skills !== undefined) alumni.skills = value.skills;
    if (value.availableForMentorship !== undefined) alumni.availableForMentorship = value.availableForMentorship;
    if (value.availableForReferrals !== undefined) alumni.availableForReferrals = value.availableForReferrals;
    if (value.availableForGuestLecture !== undefined) alumni.availableForGuestLecture = value.availableForGuestLecture;
    if (value.allowContactRequests !== undefined) alumni.allowContactRequests = value.allowContactRequests;
    if (value.clearPhoto === true) {
      alumni.profilePhoto = '';
      alumni.photo = '';
      alumni.photoUrl = '';
      alumni.photoPublicId = '';
    }
    if (value.isFeatured !== undefined) alumni.isFeatured = value.isFeatured;
    if (value.featuredOrder !== undefined) alumni.featuredOrder = value.featuredOrder;

    await alumni.save();
    await alumni.populate([
      { path: 'institutionId', select: 'name shortName slug establishedYear' },
      { path: 'departmentId', select: 'name slug' }
    ]);

    await logAuditEvent({
      req,
      action: 'PROFILE_EDITED',
      entityType: 'Alumni',
      entityId: alumni._id,
      institutionId: alumni.institutionId?._id || alumni.institutionId || null,
      summary: `${req.admin.username} edited alumni profile ${alumni.name}`,
      metadata: {
        updatedFields: Object.keys(value),
        ...(value.clearPhoto ? { photoCleared: true } : {})
      }
    });

    return sendSuccess(res, alumni, HTTP_STATUS.OK, 'Alumni updated successfully');
  } catch (error) {
    console.error('Error updating alumni:', error);
    return sendError(res, ERROR_MESSAGES.UPDATE_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/admin/alumni/:id/duplicates - Check for potential duplicate records across the directory
 */
const getAlumniDuplicates = async (req, res) => {
  try {
    const alumni = await Alumni.findById(req.params.id);
    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    if (!canAccessInstitution(req.admin, alumni.institutionId)) {
      return sendError(res, 'Forbidden for this institution record', HTTP_STATUS.FORBIDDEN);
    }

    const emailKey = (alumni.normalizedEmail || alumni.email || '').trim().toLowerCase();
    const rawPhoneDigits = String(alumni.phone || alumni.mobile || '').replace(/\D/g, '');
    const last10Phone = rawPhoneDigits.length >= 10 ? rawPhoneDigits.slice(-10) : '';

    const matchConditions = [];
    if (emailKey) {
      matchConditions.push({ normalizedEmail: emailKey });
      matchConditions.push({ email: emailKey });
    }
    if (last10Phone) {
      const escapedPhone = last10Phone.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      matchConditions.push({ phone: { $regex: `${escapedPhone}$` } });
      matchConditions.push({ mobile: { $regex: `${escapedPhone}$` } });
    }

    if (matchConditions.length === 0) {
      return sendSuccess(res, { matches: [] });
    }

    const candidates = await Alumni.find({
      _id: { $ne: alumni._id },
      $or: matchConditions
    })
      .select(
        'publicId name email phone mobile batch department status approvalStatus visibilityStatus institutionId profilePhoto photo photoUrl'
      )
      .populate('institutionId', 'name shortName slug')
      .limit(10)
      .lean();

    const matches = candidates
      .map((doc) => {
        const docEmail = (doc.email || '').trim().toLowerCase();
        const docPhoneDigits = String(doc.phone || doc.mobile || '').replace(/\D/g, '');
        const docLast10 = docPhoneDigits.length >= 10 ? docPhoneDigits.slice(-10) : '';
        const matchedOn = [];
        if (emailKey && docEmail === emailKey) matchedOn.push('email');
        if (last10Phone && docLast10 === last10Phone) matchedOn.push('phone');
        const effectiveStatus = (doc.approvalStatus || doc.status || 'PENDING').toUpperCase();
        const effectiveVisibility = (doc.visibilityStatus || 'PUBLISHED').toUpperCase();
        return {
          _id: doc._id,
          publicId: doc.publicId || '',
          name: doc.name,
          email: doc.email,
          phone: doc.phone || doc.mobile || '',
          batch: doc.batch,
          department: doc.department,
          approvalStatus: effectiveStatus,
          visibilityStatus: effectiveVisibility,
          institutionId: doc.institutionId || null,
          profilePhoto: doc.profilePhoto || doc.photoUrl || doc.photo || '',
          matchedOn
        };
      })
      .sort((a, b) => {
        const aPub = a.approvalStatus === 'APPROVED' && a.visibilityStatus === 'PUBLISHED' ? 1 : 0;
        const bPub = b.approvalStatus === 'APPROVED' && b.visibilityStatus === 'PUBLISHED' ? 1 : 0;
        return bPub - aPub;
      });

    return sendSuccess(res, { matches });
  } catch (error) {
    console.error('Error checking alumni duplicates:', error);
    return sendError(res, 'Failed to check duplicates', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * PUT /api/admin/alumni/:id/visibility - Hide, restore, or archive an alumni profile
 */
const updateVisibility = async (req, res) => {
  try {
    const nextVis = String(req.body?.visibilityStatus || '').trim().toUpperCase();
    if (!VISIBILITY_STATUSES.includes(nextVis)) {
      return sendError(res, 'Invalid visibility status', HTTP_STATUS.BAD_REQUEST);
    }

    const alumni = await Alumni.findById(req.params.id);
    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    if (!canAccessInstitution(req.admin, alumni.institutionId)) {
      return sendError(res, 'Forbidden for this institution record', HTTP_STATUS.FORBIDDEN);
    }

    alumni.visibilityStatus = nextVis;
    // Phase 7.7: automatically unfeature hidden or archived alumni
    if (nextVis !== 'PUBLISHED' && alumni.isFeatured) {
      alumni.isFeatured = false;
    }
    await alumni.save();

    const auditAction =
      nextVis === 'HIDDEN'
        ? 'PROFILE_HIDDEN'
        : nextVis === 'ARCHIVED'
          ? 'PROFILE_ARCHIVED'
          : 'PROFILE_RESTORED';

    await logAuditEvent({
      req,
      action: auditAction,
      entityType: 'Alumni',
      entityId: alumni._id,
      institutionId: alumni.institutionId || null,
      summary: `${req.admin.username} set visibility of ${alumni.name} to ${nextVis}`
    });

    return sendSuccess(res, alumni, HTTP_STATUS.OK, `Profile visibility set to ${nextVis}`);
  } catch (err) {
    console.error('Error updating visibility:', err);
    return sendError(res, 'Failed to update visibility', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * PUT /api/admin/alumni/:id/feature - Feature or reorder an approved & published alumni on homepage
 */
const updateFeatured = async (req, res) => {
  try {
    const alumni = await Alumni.findById(req.params.id);
    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    if (!canAccessInstitution(req.admin, alumni.institutionId)) {
      return sendError(res, 'Forbidden for this institution record', HTTP_STATUS.FORBIDDEN);
    }

    const isFeatured = Boolean(req.body?.isFeatured);
    const isHiddenOrArchived = ['HIDDEN', 'ARCHIVED'].includes(alumni.visibilityStatus);
    if (isFeatured && (alumni.status !== ALUMNI_STATUS.APPROVED || isHiddenOrArchived)) {
      return sendError(
        res,
        'Only approved and published alumni can be featured on the homepage',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const updateFields = { isFeatured };
    if (isFeatured) {
      if (alumni.approvalStatus !== 'APPROVED') {
        updateFields.approvalStatus = 'APPROVED';
      }
      if (!alumni.visibilityStatus) {
        updateFields.visibilityStatus = 'PUBLISHED';
      }
    }
    if (req.body?.featuredOrder !== undefined) {
      const orderNum = Number.parseInt(String(req.body.featuredOrder), 10);
      if (Number.isFinite(orderNum) && orderNum >= 0) {
        updateFields.featuredOrder = orderNum;
      }
    }

    const updated = await Alumni.findByIdAndUpdate(
      alumni._id,
      { $set: updateFields },
      { new: true }
    );

    await logAuditEvent({
      req,
      action: 'PROFILE_FEATURED_UPDATED',
      entityType: 'Alumni',
      entityId: updated._id,
      institutionId: updated.institutionId || null,
      summary: `${req.admin.username} ${isFeatured ? 'featured' : 'unfeatured'} ${updated.name}`
    });

    return sendSuccess(res, updated, HTTP_STATUS.OK, 'Featured alumni status updated');
  } catch (err) {
    console.error('Error updating featured alumni:', err);
    return sendError(res, 'Failed to update featured status', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Soft-archive by default on DELETE /api/admin/:id (hard delete only for SUPER_ADMIN with ?hardDelete=true)
 */
const deleteAlumni = async (req, res) => {
  try {
    const alumni = await Alumni.findById(req.params.id);
    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    if (!canAccessInstitution(req.admin, alumni.institutionId)) {
      return sendError(res, 'Forbidden for this institution record', HTTP_STATUS.FORBIDDEN);
    }

    const hardDelete =
      req.query.hardDelete === 'true' && req.admin.normalizedRole === ADMIN_ROLES.SUPER_ADMIN;

    if (hardDelete) {
      await Alumni.findByIdAndDelete(alumni._id);
    } else {
      alumni.visibilityStatus = 'ARCHIVED';
      alumni.isFeatured = false;
      await alumni.save();
    }

    await logAuditEvent({
      req,
      action: 'PROFILE_ARCHIVED',
      entityType: 'Alumni',
      entityId: alumni._id,
      institutionId: alumni.institutionId || null,
      summary: `${req.admin.username} ${hardDelete ? 'permanently deleted' : 'archived'} ${alumni.name}`
    });

    return sendSuccess(
      res,
      null,
      HTTP_STATUS.OK,
      hardDelete ? 'Alumni deleted permanently' : 'Alumni archived successfully'
    );
  } catch (error) {
    console.error('Error deleting alumni:', error);
    return sendError(res, ERROR_MESSAGES.DELETE_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * POST /api/admin/alumni/bulk-action - Individualized RBAC-safe bulk operations (Phase 7.3)
 */
const bulkAdminAction = async (req, res) => {
  try {
    const { action, ids, institutionId, departmentId } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return sendError(res, 'Select at least one alumni record', HTTP_STATUS.BAD_REQUEST);
    }

    const allowedActions = ['ASSIGN_INSTITUTION', 'ASSIGN_DEPARTMENT', 'APPROVE', 'ARCHIVE'];
    if (!allowedActions.includes(action)) {
      return sendError(res, 'Invalid bulk action', HTTP_STATUS.BAD_REQUEST);
    }

    let targetInst = null;
    let targetDept = null;
    if (action === 'ASSIGN_INSTITUTION' || action === 'ASSIGN_DEPARTMENT') {
      if (!institutionId || !/^[0-9a-fA-F]{24}$/.test(institutionId)) {
        return sendError(res, 'Valid institutionId is required', HTTP_STATUS.BAD_REQUEST);
      }
      if (!canAccessInstitution(req.admin, institutionId)) {
        return sendError(res, 'Forbidden for target institution', HTTP_STATUS.FORBIDDEN);
      }
      targetInst = await Institution.findById(institutionId);
      if (!targetInst) {
        return sendError(res, 'Target institution not found', HTTP_STATUS.NOT_FOUND);
      }
      if (action === 'ASSIGN_DEPARTMENT') {
        targetDept = await Department.findOne({ _id: departmentId, institutionId: targetInst._id });
        if (!targetDept) {
          return sendError(res, 'Valid departmentId belonging to institution is required', HTTP_STATUS.BAD_REQUEST);
        }
      }
    }

    let affected = 0;
    let skipped = 0;
    let failed = 0;
    const errors = [];

    for (const id of ids) {
      try {
        const doc = await Alumni.findById(id);
        if (!doc) {
          failed += 1;
          errors.push({ id, reason: 'Record not found' });
          continue;
        }
        // For ASSIGN_INSTITUTION, SUPER_ADMIN can assign previously unassigned records
        const hasAccess =
          doc.institutionId === null && req.admin.normalizedRole === ADMIN_ROLES.SUPER_ADMIN
            ? true
            : canAccessInstitution(req.admin, doc.institutionId);

        if (!hasAccess) {
          failed += 1;
          errors.push({ id, reason: 'Insufficient institution permission' });
          continue;
        }

        if (action === 'ASSIGN_INSTITUTION') {
          doc.institutionId = targetInst._id;
          await doc.save();
          affected += 1;
        } else if (action === 'ASSIGN_DEPARTMENT') {
          doc.institutionId = targetInst._id;
          doc.departmentId = targetDept._id;
          doc.department = targetDept.name;
          doc.branch = targetDept.name;
          await doc.save();
          affected += 1;
        } else if (action === 'APPROVE') {
          if (doc.status === ALUMNI_STATUS.APPROVED) {
            skipped += 1;
          } else {
            await transitionApplicationStatus({
              alumniId: doc._id,
              toStatus: 'APPROVED',
              admin: req.admin,
              req
            });
            affected += 1;
          }
        } else if (action === 'ARCHIVE') {
          if (doc.visibilityStatus === 'ARCHIVED') {
            skipped += 1;
          } else {
            doc.visibilityStatus = 'ARCHIVED';
            doc.isFeatured = false;
            await doc.save();
            affected += 1;
          }
        }
      } catch (err) {
        failed += 1;
        errors.push({ id, reason: err.message });
      }
    }

    await logAuditEvent({
      req,
      action: 'BULK_ADMIN_ACTION',
      entityType: 'Alumni',
      institutionId: targetInst?._id || null,
      summary: `${req.admin.username} ran bulk action ${action} (affected=${affected}, skipped=${skipped}, failed=${failed})`,
      metadata: { action, count: ids.length, affected, skipped, failed }
    });

    return sendSuccess(res, { affected, skipped, failed, errors });
  } catch (err) {
    console.error('Error in bulkAdminAction:', err);
    return sendError(res, 'Bulk operation failed', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/admin/alumni/:id/history - Review history + ActivityLog trail
 */
const getAlumniHistory = async (req, res) => {
  try {
    const alumni = await Alumni.findById(req.params.id).select('+reviewHistory');
    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    if (!canAccessInstitution(req.admin, alumni.institutionId)) {
      return sendError(res, 'Forbidden for this institution record', HTTP_STATUS.FORBIDDEN);
    }

    const logs = await ActivityLog.find({
      entityType: 'Alumni',
      entityId: String(alumni._id)
    }).sort({ createdAt: -1 });

    return sendSuccess(res, {
      reviewHistory: alumni.reviewHistory || [],
      activityLogs: logs
    });
  } catch (err) {
    console.error('Error fetching alumni history:', err);
    return sendError(res, 'Failed to fetch alumni history', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Legacy Bulk Upload Alumni from Excel / CSV (preserved backward compatibility)
 */
const bulkUploadAlumni = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 'Please upload an Excel (.xlsx/.xls) or CSV file', HTTP_STATUS.BAD_REQUEST);
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const rawRows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    const sheetData = rawRows.map((row) => {
      const normalized = {};
      for (const key of Object.keys(row)) {
        normalized[key.trim().toLowerCase()] = row[key];
      }
      return normalized;
    });

    const col = (row, ...keys) => {
      for (const key of keys) {
        const val = row[key.trim().toLowerCase()];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
      return '';
    };

    let insertedCount = 0;
    let updatedCount = 0;
    const errors = [];

    const BATCH_SIZE = 10;
    for (let i = 0; i < sheetData.length; i += BATCH_SIZE) {
      const batch = sheetData.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (row) => {
          try {
            const email = col(row, 'email', 'email address', 'e-mail').toLowerCase();
            const mobile = col(row, 'mobile no.', 'mobile no', 'mobile', 'phone', 'phone no.', 'phone no', 'contact', 'contact no.', 'mobile number');
            const fullName = col(row, 'full name', 'name', 'fullname', 'student name', 'alumni name');

            if (!email && !mobile && !fullName) return;

            const passoutYear = Number(col(row, 'passout year', 'passing year', 'batch', 'year', 'graduation year')) || null;
            const branch = col(row, 'branch', 'department', 'dept', 'stream', 'course');
            const currentStatus = col(row, 'current status', 'status', 'employment status');

            const rawRole = sanitizeString(col(row, 'current job title/role', 'job title', 'role', 'designation', 'position', 'current role'));
            const rawCompany = sanitizeString(col(row, 'company / organization', 'company', 'organization', 'organisation', 'employer', 'company name'));
            const currentLocation = sanitizeString(col(row, 'current location', 'location', 'city', 'current city'));
            const hometown = sanitizeString(col(row, 'hometown', 'home town', 'native place', 'native'));
            const linkedin = sanitizeString(col(row, 'linkedin profile', 'linkedin', 'linkedin url', 'linkedin link'));
            const rawPhotoUrl = sanitizeString(col(row,
              'cloudinary direct link', 'photo thumbnail url', 'photo drive link',
              'photo url', 'photo link', 'image url', 'image link', 'photo', 'image',
              'profile photo', 'profile picture', 'profile pic'
            ));

            const directPhotoUrl = formatGoogleDriveUrl(rawPhotoUrl);
            const isWorking = currentStatus.toLowerCase().includes('work') || Boolean(rawRole && rawCompany);
            let isCurrentlyEmployed = false;
            let companyName = null;
            let jobTitle = null;
            let institutionName = null;
            let employmentType = null;
            let displayHeadline = '';

            if (isWorking) {
              isCurrentlyEmployed = true;
              jobTitle = rawRole;
              companyName = rawCompany;
              const combined = `${jobTitle || ''} ${companyName || ''}`.toLowerCase();
              const isGovt = GOVT_KEYWORDS.some((kw) => combined.includes(kw));
              employmentType = isGovt ? 'GOVERNMENT' : 'PRIVATE';
              displayHeadline = jobTitle && companyName
                ? `${jobTitle} at ${companyName}`
                : (jobTitle || companyName || 'Employed');
            } else if (currentStatus.toLowerCase().includes('studying') || currentStatus.toLowerCase().includes('higher')) {
              institutionName = rawCompany;
              displayHeadline = institutionName ? `Student at ${institutionName}` : 'Pursuing Higher Studies';
            } else if (currentStatus.toLowerCase().includes('preparing')) {
              displayHeadline = 'Preparing for Competitive Exams';
            } else {
              displayHeadline = currentStatus;
            }

            let resolvedPhotoUrl = directPhotoUrl || null;
            let photoPublicId = null;

            if (directPhotoUrl) {
              try {
                const photoData = await uploadToCloudinary(directPhotoUrl, 'alumni_profiles', mobile || email);
                if (photoData) {
                  resolvedPhotoUrl = typeof photoData === 'string' ? photoData : (photoData.secure_url || directPhotoUrl);
                  photoPublicId = photoData.public_id || null;
                }
              } catch (cloudErr) {
                console.warn(`⚠️ Cloudinary failed for ${fullName}: ${cloudErr.message}`);
              }
            }

            const updateDoc = {
              name: fullName,
              fullName,
              email,
              phone: mobile,
              mobile,
              batch: passoutYear ? String(passoutYear) : '2022',
              passoutYear,
              department: branch || 'Other',
              branch,
              currentStatus,
              isCurrentlyEmployed,
              employmentType,
              employmentSector: employmentType,
              role: jobTitle || '',
              jobTitle: jobTitle || '',
              company: companyName || '',
              companyName: companyName || '',
              institutionName: institutionName || '',
              location: currentLocation || '',
              currentLocation: currentLocation || '',
              hometown: hometown || '',
              linkedin: linkedin || '',
              linkedinProfile: linkedin || '',
              displayHeadline,
              registrationSource: 'BULK_IMPORT',
              status: ALUMNI_STATUS.APPROVED,
              approvalStatus: 'APPROVED',
              ...(resolvedPhotoUrl && { photo: resolvedPhotoUrl, photoUrl: resolvedPhotoUrl }),
              ...(photoPublicId && { photoPublicId })
            };

            const queryConditions = [];
            if (email) queryConditions.push({ email });
            if (mobile) queryConditions.push({ mobile });
            if (mobile) queryConditions.push({ phone: mobile });

            const result = await Alumni.updateOne(
              { $or: queryConditions },
              { $set: updateDoc },
              { upsert: true }
            );

            if (result.upsertedCount > 0) {
              insertedCount += 1;
            } else {
              updatedCount += 1;
            }
          } catch (rowErr) {
            errors.push({ name: row['Full Name'] || row['Email'] || 'Unknown', error: rowErr.message });
          }
        })
      );
    }

    return sendSuccess(res, {
      inserted: insertedCount,
      updated: updatedCount,
      errorsCount: errors.length,
      errors
    }, HTTP_STATUS.OK, 'Bulk processing completed');
  } catch (err) {
    console.error('Upload Error:', err);
    return sendError(res, err.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  login,
  verifyToken,
  getAdminStats,
  getDashboardStats,
  getPendingAlumni,
  getAllAlumni,
  listAlumniAdmin,
  createAlumniAdmin,
  reviewAlumni,
  approveAlumni,
  rejectAlumni,
  updateAlumni,
  updateVisibility,
  updateFeatured,
  deleteAlumni,
  bulkAdminAction,
  getAlumniHistory,
  getAlumniDuplicates,
  bulkUploadAlumni,
  buildAdminAlumniQuery
};
