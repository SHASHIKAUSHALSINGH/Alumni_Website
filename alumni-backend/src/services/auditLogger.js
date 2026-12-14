const crypto = require('crypto');
const ActivityLog = require('../models/ActivityLog');

/**
 * Non-throwing audit logger for administrative and security-sensitive operations (Phase 19).
 */
const logAuditEvent = async ({
  req,
  admin,
  action,
  entityType,
  entityId = '',
  institutionId = null,
  summary,
  metadata = {}
}) => {
  try {
    const actor = admin || req?.admin || null;
    const rawIp = req ? String(req.ip || req.headers?.['x-forwarded-for'] || '') : '';
    const ipHash = rawIp
      ? crypto.createHash('sha256').update(rawIp).digest('hex').slice(0, 32)
      : '';

    return await ActivityLog.create({
      actorId: actor?.id || null,
      actorUsername: actor?.username || 'system',
      actorRole: actor?.normalizedRole || actor?.role || 'SYSTEM',
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      institutionId: institutionId || null,
      summary,
      metadata,
      ipHash
    });
  } catch (err) {
    // Never fail business transactions if audit log write encounters an error, but log server-side
    console.error('⚠️ Failed to record ActivityLog:', err.message);
    return null;
  }
};

module.exports = {
  logAuditEvent
};
