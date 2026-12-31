const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { ADMIN_ROLES, normalizeAdminRole } = require('../models/Admin');

const PREVIEWABLE_ROLES = new Set([
  ADMIN_ROLES.INSTITUTION_ADMIN,
  ADMIN_ROLES.CONTENT_EDITOR
]);

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const admin = await Admin.findById(decoded.id);
    if (!admin) {
      return res.status(401).json({
        success: false,
        error: 'Invalid token. Admin not found.'
      });
    }

    if (admin.isActive === false) {
      return res.status(403).json({
        success: false,
        error: 'Administrator account is deactivated.'
      });
    }

    const realAssignedInstitutionIds = (admin.assignedInstitutionIds || []).map((id) => String(id));
    const realRole = normalizeAdminRole(admin.role, realAssignedInstitutionIds);
    const primaryAdminUsername = process.env.ADMIN_USERNAME || 'admin';
    const isPrimaryAdmin = admin.username === primaryAdminUsername;

    let effectiveRole = realRole;
    let effectiveInstitutionIds = realAssignedInstitutionIds;
    let isPreview = false;

    // Safe "View As" role preview: ONLY honored when the real DB user is an active SUPER_ADMIN
    if (realRole === ADMIN_ROLES.SUPER_ADMIN) {
      const rawPreviewRole = String(req.headers['x-preview-role'] || '').trim().toUpperCase();
      if (PREVIEWABLE_ROLES.has(rawPreviewRole)) {
        const rawInstHeader = String(req.headers['x-preview-institutions'] || '').trim();
        const parsedPreviewIds = rawInstHeader
          ? Array.from(
              new Set(
                rawInstHeader
                  .split(',')
                  .map((s) => s.trim())
                  .filter((s) => OBJECT_ID_RE.test(s))
              )
            )
          : [];

        // Require at least one valid institution when previewing INSTITUTION_ADMIN
        if (rawPreviewRole !== ADMIN_ROLES.INSTITUTION_ADMIN || parsedPreviewIds.length > 0) {
          effectiveRole = rawPreviewRole;
          effectiveInstitutionIds = parsedPreviewIds;
          isPreview = true;
        }
      }
    }

    req.admin = {
      id: admin._id,
      username: admin.username,
      email: admin.email,
      role: admin.role,
      normalizedRole: effectiveRole,
      realRole,
      isPreview,
      isPrimaryAdmin,
      assignedInstitutionIds: effectiveInstitutionIds
    };

    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Invalid token.'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expired. Please login again.'
      });
    }
    return res.status(500).json({
      success: false,
      error: 'Authentication failed.'
    });
  }
};

module.exports = authMiddleware;
