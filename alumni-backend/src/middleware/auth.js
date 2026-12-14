const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { normalizeAdminRole } = require('../models/Admin');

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

    const assignedInstitutionIds = (admin.assignedInstitutionIds || []).map((id) => String(id));
    const normalizedRole = normalizeAdminRole(admin.role, assignedInstitutionIds);

    req.admin = {
      id: admin._id,
      username: admin.username,
      email: admin.email,
      role: admin.role,
      normalizedRole,
      assignedInstitutionIds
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
