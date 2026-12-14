const { ADMIN_ROLES } = require('../models/Admin');
const { HTTP_STATUS } = require('../constants');
const { sendError } = require('../utils/responseHelper');

/**
 * Middleware enforcing allowed admin roles on backend endpoints (Phase 16 RBAC).
 */
const requireRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.admin) {
      return sendError(res, 'Authentication required', HTTP_STATUS.UNAUTHORIZED);
    }

    const effectiveRole = req.admin.normalizedRole;
    if (!allowedRoles.includes(effectiveRole)) {
      return sendError(
        res,
        'You do not have permission to perform this action',
        HTTP_STATUS.FORBIDDEN
      );
    }

    return next();
  };
};

/**
 * Checks whether the current admin is authorized to access a specific institutionId.
 * - SUPER_ADMIN: full access to all institutions and unassigned records.
 * - INSTITUTION_ADMIN / CONTENT_EDITOR with assignedInstitutionIds: restricted strictly to assigned institutions.
 */
const canAccessInstitution = (admin, institutionId) => {
  if (!admin) return false;
  if (admin.normalizedRole === ADMIN_ROLES.SUPER_ADMIN) return true;

  const assigned = admin.assignedInstitutionIds || [];
  if (assigned.length === 0) {
    // INSTITUTION_ADMIN without assigned institutions has no cross-institution privileges
    return admin.normalizedRole === ADMIN_ROLES.CONTENT_EDITOR && !institutionId;
  }

  if (!institutionId) return false;
  const targetId = String(institutionId._id || institutionId);
  return assigned.includes(targetId);
};

/**
 * Builds a MongoDB institution scoping filter for list/stats/export queries.
 * Returns `{ allowed: true, filter: {} }` for SUPER_ADMIN, or `{ allowed: true, filter: { institutionId: ... } }`
 * for scoped admins, or `{ allowed: false }` if the admin requested an unauthorized institutionId.
 */
const resolveAdminInstitutionFilter = (admin, requestedInstitutionId) => {
  const cleanRequested =
    typeof requestedInstitutionId === 'string' && /^[0-9a-fA-F]{24}$/.test(requestedInstitutionId)
      ? requestedInstitutionId
      : null;

  if (admin.normalizedRole === ADMIN_ROLES.SUPER_ADMIN) {
    if (requestedInstitutionId === 'unassigned') {
      return { allowed: true, filter: { institutionId: null } };
    }
    return {
      allowed: true,
      filter: cleanRequested ? { institutionId: cleanRequested } : {}
    };
  }

  const assigned = admin.assignedInstitutionIds || [];
  if (assigned.length === 0) {
    return { allowed: false, filter: { _id: { $in: [] } } };
  }

  if (requestedInstitutionId === 'unassigned') {
    return { allowed: false, filter: { _id: { $in: [] } } };
  }

  if (cleanRequested) {
    if (!assigned.includes(cleanRequested)) {
      return { allowed: false, filter: { _id: { $in: [] } } };
    }
    return { allowed: true, filter: { institutionId: cleanRequested } };
  }

  return {
    allowed: true,
    filter: { institutionId: { $in: assigned } }
  };
};

module.exports = {
  ADMIN_ROLES,
  requireRoles,
  canAccessInstitution,
  resolveAdminInstitutionFilter
};
