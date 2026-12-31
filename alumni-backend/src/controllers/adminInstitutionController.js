const Joi = require('joi');
const Admin = require('../models/Admin');
const Institution = require('../models/Institution');
const Department = require('../models/Department');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const { normalizeAdminRole, ADMIN_ROLES } = require('../models/Admin');
const { canAccessInstitution, resolveAdminInstitutionFilter } = require('../middleware/rbac');
const { logAuditEvent } = require('../services/auditLogger');
const { parsePagination } = require('../utils/query');
const { slugify } = require('../utils/slug');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS, ERROR_MESSAGES } = require('../constants');

const verificationSchema = Joi.object({
  sourceUrls: Joi.array().items(Joi.string().trim().uri({ scheme: ['http', 'https'] })).optional(),
  verifiedAt: Joi.string().trim().allow('').max(40).optional(),
  verificationStatus: Joi.string().valid('VERIFIED', 'PARTIAL', 'UNCONFIRMED').optional(),
  notes: Joi.array().items(Joi.string().trim().max(1000)).optional()
});

const institutionSchema = Joi.object({
  name: Joi.string().trim().min(3).max(200).required(),
  shortName: Joi.string().trim().min(2).max(80).required(),
  slug: Joi.string().trim().lowercase().pattern(/^[a-z0-9-]+$/).optional(),
  institutionCode: Joi.string().trim().allow('').max(60).optional(),
  institutionType: Joi.string().trim().allow('').max(80).optional(),
  heroTagline: Joi.string().trim().allow('').max(200).optional(),
  establishedYear: Joi.number().integer().min(1900).max(new Date().getFullYear()).required(),
  description: Joi.string().allow('').max(3000).optional(),
  history: Joi.string().allow('').max(5000).optional(),
  affiliation: Joi.string().allow('').max(300).optional(),
  approvalDetails: Joi.string().allow('').max(300).optional(),
  address: Joi.string().allow('').max(400).optional(),
  locationLabel: Joi.string().trim().allow('').max(200).optional(),
  addressNote: Joi.string().allow('').max(1000).optional(),
  district: Joi.string().allow('').max(100).optional(),
  state: Joi.string().allow('').max(100).optional(),
  postalCode: Joi.string().allow('').max(20).optional(),
  contactEmail: Joi.string().trim().email().allow('').optional(),
  contactPhone: Joi.string().trim().allow('').max(40).optional(),
  officeHours: Joi.string().trim().allow('').max(120).optional(),
  website: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('').optional(),
  googleMapsUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('').optional(),
  reportedFacultyStaffCount: Joi.number().integer().min(0).max(5000).allow(null).optional(),
  coreDepartmentCount: Joi.number().integer().min(0).max(100).allow(null).optional(),
  publishedSeatIntake: Joi.object({
    total: Joi.number().integer().min(0).max(10000).allow(null).optional(),
    regular: Joi.number().integer().min(0).max(10000).allow(null).optional(),
    lateral: Joi.number().integer().min(0).max(10000).allow(null).optional()
  }).optional(),
  principalDetails: Joi.object().optional(),
  facilities: Joi.array().optional(),
  milestones: Joi.array().optional(),
  campusImages: Joi.array().optional(),
  faculty: Joi.array().optional(),
  verification: verificationSchema.optional(),
  isActive: Joi.boolean().optional()
});

const departmentSchema = Joi.object({
  institutionId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
  name: Joi.string().trim().min(2).max(160).required(),
  shortName: Joi.string().trim().allow('').max(40).optional(),
  slug: Joi.string().trim().lowercase().pattern(/^[a-z0-9-]+$/).optional(),
  departmentCode: Joi.string().trim().allow('').max(40).optional(),
  regularProgramCode: Joi.string().trim().allow('').max(40).optional(),
  lateralProgramCode: Joi.string().trim().allow('').max(40).optional(),
  programCodeSourceLabel: Joi.string().trim().allow('').max(80).optional(),
  description: Joi.string().allow('').max(2000).optional(),
  courseType: Joi.string().trim().allow('').max(80).optional(),
  courseDuration: Joi.number().integer().min(1).max(6).optional(),
  establishedYear: Joi.number().integer().min(1900).max(new Date().getFullYear()).allow(null).optional(),
  introducedYear: Joi.number().integer().min(1900).max(new Date().getFullYear()).allow(null).optional(),
  intake: Joi.number().integer().min(1).max(1000).allow(null).optional(),
  regularIntake: Joi.number().integer().min(0).max(1000).allow(null).optional(),
  lateralIntake: Joi.number().integer().min(0).max(1000).allow(null).optional(),
  totalIntake: Joi.number().integer().min(0).max(1000).allow(null).optional(),
  admissionStatus: Joi.string().valid('ACTIVE', 'UNCONFIRMED', 'HISTORICAL').optional(),
  admissionStatusNote: Joi.string().allow('').max(1000).optional(),
  hodConfirmationStatus: Joi.string().valid('CONFIRMED', 'NOT_CONFIRMED').optional(),
  headOfDepartment: Joi.object().optional(),
  faculty: Joi.array().items(
    Joi.object({
      name: Joi.string().trim().min(1).max(160).required(),
      designation: Joi.string().trim().allow('').max(120).optional(),
      isHod: Joi.boolean().optional(),
      qualification: Joi.string().trim().allow('').max(160).optional(),
      specialization: Joi.string().trim().allow('').max(200).optional()
    })
  ).optional(),
  laboratories: Joi.array().optional(),
  historicalAliases: Joi.array().items(Joi.string().trim()).optional(),
  verification: verificationSchema.optional(),
  isActive: Joi.boolean().optional(),
  isAvailableForRegistration: Joi.boolean().optional()
});

const listAdminInstitutions = async (req, res) => {
  try {
    const filter = {};
    if (req.admin.normalizedRole !== ADMIN_ROLES.SUPER_ADMIN) {
      filter._id = { $in: req.admin.assignedInstitutionIds || [] };
    }
    const institutions = await Institution.find(filter).sort({ establishedYear: 1, name: 1 });
    return sendSuccess(res, institutions);
  } catch (err) {
    console.error('Error listing admin institutions:', err);
    return sendError(res, 'Failed to fetch institutions', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const createInstitution = async (req, res) => {
  try {
    const { error, value } = institutionSchema.validate(req.body || {}, {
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

    const slug = value.slug || slugify(value.shortName || value.name);
    const exists = await Institution.findOne({ slug });
    if (exists) {
      return sendError(res, 'An institution with this slug already exists', HTTP_STATUS.CONFLICT);
    }

    const created = await Institution.create({ ...value, slug });

    await logAuditEvent({
      req,
      action: 'INSTITUTION_CREATED',
      entityType: 'Institution',
      entityId: created._id,
      institutionId: created._id,
      summary: `${req.admin.username} created institution ${created.name}`
    });

    return sendSuccess(res, created, HTTP_STATUS.CREATED, 'Institution created successfully');
  } catch (err) {
    console.error('Error creating institution:', err);
    return sendError(res, 'Failed to create institution', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const updateInstitution = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return sendError(res, 'Institution not found', HTTP_STATUS.NOT_FOUND);
    }

    if (!canAccessInstitution(req.admin, id)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const updateSchema = institutionSchema.fork(
      ['name', 'shortName', 'establishedYear'],
      (field) => field.optional()
    );
    const { error, value } = updateSchema.validate(req.body || {}, {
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

    const updated = await Institution.findByIdAndUpdate(
      id,
      { $set: value },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return sendError(res, 'Institution not found', HTTP_STATUS.NOT_FOUND);
    }

    await logAuditEvent({
      req,
      action: 'INSTITUTION_UPDATED',
      entityType: 'Institution',
      entityId: updated._id,
      institutionId: updated._id,
      summary: `${req.admin.username} updated institution ${updated.name}`,
      metadata: { updatedFields: Object.keys(value) }
    });

    return sendSuccess(res, updated, HTTP_STATUS.OK, 'Institution updated successfully');
  } catch (err) {
    console.error('Error updating institution:', err);
    return sendError(res, 'Failed to update institution', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listAdminDepartments = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for the requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const departments = await Department.find(scope.filter)
      .populate('institutionId', 'name shortName slug')
      .sort({ name: 1 });

    return sendSuccess(res, departments);
  } catch (err) {
    console.error('Error listing admin departments:', err);
    return sendError(res, 'Failed to fetch departments', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const createDepartment = async (req, res) => {
  try {
    const { error, value } = departmentSchema.validate(req.body || {}, {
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
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const inst = await Institution.findById(value.institutionId);
    if (!inst) {
      return sendError(res, 'Institution not found', HTTP_STATUS.NOT_FOUND);
    }

    const slug = value.slug || slugify(value.name);
    const dup = await Department.findOne({ institutionId: inst._id, slug });
    if (dup) {
      return sendError(
        res,
        'Department with this slug already exists in this institution',
        HTTP_STATUS.CONFLICT
      );
    }

    const created = await Department.create({ ...value, slug });

    await logAuditEvent({
      req,
      action: 'DEPARTMENT_CREATED',
      entityType: 'Department',
      entityId: created._id,
      institutionId: inst._id,
      summary: `${req.admin.username} created department ${created.name} under ${inst.shortName}`
    });

    return sendSuccess(res, created, HTTP_STATUS.CREATED, 'Department created successfully');
  } catch (err) {
    console.error('Error creating department:', err);
    return sendError(res, 'Failed to create department', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const updateDepartment = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const existing = /^[0-9a-fA-F]{24}$/.test(id) ? await Department.findById(id) : null;
    if (!existing) {
      return sendError(res, 'Department not found', HTTP_STATUS.NOT_FOUND);
    }

    if (!canAccessInstitution(req.admin, existing.institutionId)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const updateSchema = departmentSchema.fork(
      ['institutionId', 'name'],
      (field) => field.optional()
    );
    const { error, value } = updateSchema.validate(req.body || {}, {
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

    delete value.institutionId; // prevent moving departments across institutions silently

    const updated = await Department.findByIdAndUpdate(
      id,
      { $set: value },
      { new: true, runValidators: true }
    );

    await logAuditEvent({
      req,
      action: 'DEPARTMENT_UPDATED',
      entityType: 'Department',
      entityId: updated._id,
      institutionId: updated.institutionId,
      summary: `${req.admin.username} updated department ${updated.name}`,
      metadata: { updatedFields: Object.keys(value) }
    });

    return sendSuccess(res, updated, HTTP_STATUS.OK, 'Department updated successfully');
  } catch (err) {
    console.error('Error updating department:', err);
    return sendError(res, 'Failed to update department', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

// Admin User Management (SUPER_ADMIN only)
const adminCreateUserSchema = Joi.object({
  username: Joi.string().trim().min(3).max(30).required(),
  email: Joi.string().trim().email().required(),
  password: Joi.string().min(6).max(100).required(),
  role: Joi.string().valid('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR').required(),
  assignedInstitutionIds: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).default([]),
  isActive: Joi.boolean().default(true)
});

const listAdminUsers = async (req, res) => {
  try {
    const users = await Admin.find({})
      .populate('assignedInstitutionIds', 'name shortName slug')
      .sort({ createdAt: -1 });
    const primaryAdminUsername = process.env.ADMIN_USERNAME || 'admin';
    return sendSuccess(
      res,
      users.map((u) => ({
        _id: u._id,
        username: u.username,
        email: u.email,
        role: u.role,
        normalizedRole: normalizeAdminRole(u.role, u.assignedInstitutionIds),
        assignedInstitutionIds: u.assignedInstitutionIds || [],
        isActive: u.isActive !== false,
        isPrimaryAdmin: u.username === primaryAdminUsername,
        lastLogin: u.lastLogin,
        createdAt: u.createdAt
      }))
    );
  } catch (err) {
    console.error('Error listing admin users:', err);
    return sendError(res, 'Failed to fetch admin users', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const createAdminUser = async (req, res) => {
  try {
    const { error, value } = adminCreateUserSchema.validate(req.body || {}, {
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

    if (
      value.role === ADMIN_ROLES.INSTITUTION_ADMIN &&
      (!Array.isArray(value.assignedInstitutionIds) || value.assignedInstitutionIds.length === 0)
    ) {
      return sendError(
        res,
        'Institution Admin must be assigned to at least one institution',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const dup = await Admin.findOne({
      $or: [{ username: value.username }, { email: value.email.toLowerCase() }]
    });
    if (dup) {
      return sendError(res, 'Admin username or email already exists', HTTP_STATUS.CONFLICT);
    }

    const created = await Admin.create({
      username: value.username,
      email: value.email.toLowerCase(),
      password: value.password,
      role: value.role,
      assignedInstitutionIds: value.role === 'SUPER_ADMIN' ? [] : value.assignedInstitutionIds,
      isActive: value.isActive
    });

    await logAuditEvent({
      req,
      action: 'ADMIN_USER_CREATED',
      entityType: 'Admin',
      entityId: created._id,
      summary: `${req.admin.username} created admin ${created.username} (${created.role})`,
      metadata: { role: created.role, assignedInstitutionIds: created.assignedInstitutionIds }
    });

    return sendSuccess(
      res,
      {
        _id: created._id,
        username: created.username,
        email: created.email,
        role: created.role,
        assignedInstitutionIds: created.assignedInstitutionIds,
        isActive: created.isActive
      },
      HTTP_STATUS.CREATED,
      'Admin user created'
    );
  } catch (err) {
    console.error('Error creating admin user:', err);
    return sendError(res, 'Failed to create admin user', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const updateAdminUser = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const target = /^[0-9a-fA-F]{24}$/.test(id) ? await Admin.findById(id) : null;
    if (!target) {
      return sendError(res, 'Admin user not found', HTTP_STATUS.NOT_FOUND);
    }

    const updateSchema = Joi.object({
      role: Joi.string().valid('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR').optional(),
      assignedInstitutionIds: Joi.array().items(Joi.string().pattern(/^[0-9a-fA-F]{24}$/)).optional(),
      isActive: Joi.boolean().optional(),
      password: Joi.string().min(6).max(100).optional()
    });

    const { error, value } = updateSchema.validate(req.body || {}, {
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

    const currentNormalizedRole = normalizeAdminRole(target.role, target.assignedInstitutionIds);
    const nextRole = value.role !== undefined ? value.role : currentNormalizedRole;
    const nextActive = value.isActive !== undefined ? value.isActive : target.isActive !== false;
    const nextAssignedIds =
      nextRole === ADMIN_ROLES.SUPER_ADMIN
        ? []
        : value.assignedInstitutionIds !== undefined
          ? value.assignedInstitutionIds
          : (target.assignedInstitutionIds || []).map((instId) => String(instId));

    // Prevent any admin from changing their own role or deactivating themselves
    const isSelf = String(target._id) === String(req.admin.id);
    if (isSelf && (nextRole !== currentNormalizedRole || nextActive === false)) {
      return sendError(
        res,
        'You cannot change your own role or deactivate your own account',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Protect the primary seeded Super Admin account from role downgrade or deactivation
    const primaryAdminUsername = process.env.ADMIN_USERNAME || 'admin';
    if (
      target.username === primaryAdminUsername &&
      (nextRole !== ADMIN_ROLES.SUPER_ADMIN || nextActive === false)
    ) {
      return sendError(
        res,
        'The primary Super Admin account cannot be demoted or deactivated',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Prevent locking out the portal by demoting or deactivating the last active SUPER_ADMIN
    if (
      currentNormalizedRole === ADMIN_ROLES.SUPER_ADMIN &&
      target.isActive !== false &&
      (nextRole !== ADMIN_ROLES.SUPER_ADMIN || nextActive === false)
    ) {
      const otherAdmins = await Admin.find({ _id: { $ne: target._id }, isActive: { $ne: false } }).lean();
      const otherSuperCount = otherAdmins.filter(
        (u) => normalizeAdminRole(u.role, u.assignedInstitutionIds) === ADMIN_ROLES.SUPER_ADMIN
      ).length;
      if (otherSuperCount === 0) {
        return sendError(
          res,
          'Cannot demote or deactivate the last active Super Admin',
          HTTP_STATUS.BAD_REQUEST
        );
      }
    }

    if (nextRole === ADMIN_ROLES.INSTITUTION_ADMIN && nextAssignedIds.length === 0) {
      return sendError(
        res,
        'Institution Admin must be assigned to at least one institution',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (value.role !== undefined) target.role = value.role;
    target.assignedInstitutionIds = nextAssignedIds;
    if (value.isActive !== undefined) target.isActive = value.isActive;
    if (value.password) target.password = value.password;

    await target.save();

    await logAuditEvent({
      req,
      action: 'PERMISSION_CHANGED',
      entityType: 'Admin',
      entityId: target._id,
      summary: `${req.admin.username} updated admin ${target.username}`,
      metadata: {
        role: target.role,
        assignedInstitutionIds: target.assignedInstitutionIds,
        isActive: target.isActive
      }
    });

    return sendSuccess(
      res,
      {
        _id: target._id,
        username: target.username,
        email: target.email,
        role: target.role,
        assignedInstitutionIds: target.assignedInstitutionIds,
        isActive: target.isActive
      },
      HTTP_STATUS.OK,
      'Admin user updated'
    );
  } catch (err) {
    console.error('Error updating admin user:', err);
    return sendError(res, 'Failed to update admin user', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listActivityLogs = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 30, maxLimit: 100 });
    const filter = {};

    if (req.admin.normalizedRole !== ADMIN_ROLES.SUPER_ADMIN) {
      filter.institutionId = { $in: req.admin.assignedInstitutionIds || [] };
    } else if (req.query.institutionId && /^[0-9a-fA-F]{24}$/.test(req.query.institutionId)) {
      filter.institutionId = req.query.institutionId;
    }

    if (typeof req.query.action === 'string' && req.query.action.trim()) {
      filter.action = req.query.action.trim();
    }
    if (typeof req.query.entityType === 'string' && req.query.entityType.trim()) {
      filter.entityType = req.query.entityType.trim();
    }

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('institutionId', 'name shortName slug'),
      ActivityLog.countDocuments(filter)
    ]);

    return sendSuccess(res, logs, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: total > 0 ? Math.ceil(total / limit) : 0,
      limit
    });
  } catch (err) {
    console.error('Error fetching activity logs:', err);
    return sendError(res, 'Failed to fetch activity logs', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listAdminNotifications = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
    const filter = {};
    if (req.admin.normalizedRole !== ADMIN_ROLES.SUPER_ADMIN) {
      filter.institutionId = { $in: req.admin.assignedInstitutionIds || [] };
    }

    const [items, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ ...filter, isRead: false })
    ]);

    return sendSuccess(res, { items, unreadCount }, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: total > 0 ? Math.ceil(total / limit) : 0,
      limit
    });
  } catch (err) {
    console.error('Error listing notifications:', err);
    return sendError(res, 'Failed to fetch notifications', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return sendError(res, 'Notification not found', HTTP_STATUS.NOT_FOUND);
    }
    const updated = await Notification.findByIdAndUpdate(
      id,
      { $set: { isRead: true } },
      { new: true }
    );
    if (!updated) {
      return sendError(res, 'Notification not found', HTTP_STATUS.NOT_FOUND);
    }
    return sendSuccess(res, updated);
  } catch (err) {
    console.error('Error marking notification read:', err);
    return sendError(res, 'Failed to update notification', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    const filter = { isRead: false };
    if (req.admin.normalizedRole !== ADMIN_ROLES.SUPER_ADMIN) {
      filter.institutionId = { $in: req.admin.assignedInstitutionIds || [] };
    }
    await Notification.updateMany(filter, { $set: { isRead: true } });
    return sendSuccess(res, { updated: true }, HTTP_STATUS.OK, 'All notifications marked as read');
  } catch (err) {
    console.error('Error marking all notifications read:', err);
    return sendError(res, 'Failed to update notifications', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  listAdminInstitutions,
  createInstitution,
  updateInstitution,
  listAdminDepartments,
  createDepartment,
  updateDepartment,
  listAdminUsers,
  createAdminUser,
  updateAdminUser,
  listActivityLogs,
  listAdminNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
