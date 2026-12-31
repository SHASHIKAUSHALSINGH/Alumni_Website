const crypto = require('crypto');
const Alumni = require('../models/Alumni');
const { ALUMNI_STATUS } = require('../constants');
const { canAccessInstitution } = require('../middleware/rbac');
const { logAuditEvent } = require('./auditLogger');
const { notifyEvent } = require('./notificationService');

class WorkflowError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'WorkflowError';
    this.statusCode = statusCode;
  }
}

/**
 * Phase 6 Application Lifecycle State Machine:
 * - PENDING -> UNDER_REVIEW | APPROVED | CORRECTION_REQUIRED | REJECTED
 * - UNDER_REVIEW -> APPROVED | CORRECTION_REQUIRED | REJECTED
 * - CORRECTION_REQUIRED -> PENDING | UNDER_REVIEW | APPROVED | REJECTED
 */
const ALLOWED_TRANSITIONS = {
  PENDING: new Set(['UNDER_REVIEW', 'APPROVED', 'CORRECTION_REQUIRED', 'REJECTED']),
  UNDER_REVIEW: new Set(['APPROVED', 'CORRECTION_REQUIRED', 'REJECTED']),
  CORRECTION_REQUIRED: new Set(['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED']),
  APPROVED: new Set([]),
  REJECTED: new Set(['PENDING'])
};

const ACTION_MAP = {
  UNDER_REVIEW: {
    auditAction: 'PROFILE_UNDER_REVIEW',
    notifEvent: null,
    notifTitle: null
  },
  APPROVED: {
    auditAction: 'PROFILE_APPROVED',
    notifEvent: 'REGISTRATION_APPROVED',
    notifTitle: 'Alumni Application Approved'
  },
  CORRECTION_REQUIRED: {
    auditAction: 'PROFILE_CORRECTION_REQUESTED',
    notifEvent: 'CORRECTION_REQUESTED',
    notifTitle: 'Action Required: Alumni Application Correction'
  },
  REJECTED: {
    auditAction: 'PROFILE_REJECTED',
    notifEvent: 'REGISTRATION_REJECTED',
    notifTitle: 'Alumni Application Update'
  },
  PENDING: {
    auditAction: 'PROFILE_UNDER_REVIEW',
    notifEvent: null,
    notifTitle: null
  }
};

const getEffectiveApprovalStatus = (doc) => {
  if (doc.approvalStatus) return doc.approvalStatus;
  if (doc.status === 'approved') return 'APPROVED';
  if (doc.status === 'rejected') return 'REJECTED';
  return 'PENDING';
};

/**
 * Atomically transitions an alumni application status with:
 * - RBAC institution authorization
 * - Valid state transition enforcement
 * - Optimistic concurrency guard (`expectedStatus`)
 * - Mandatory rejection / correction reason enforcement
 * - Review history + ActivityLog + isolated non-blocking Notification
 */
const transitionApplicationStatus = async ({
  alumniId,
  toStatus,
  reason = '',
  expectedStatus = null,
  admin,
  req = null
}) => {
  const normalizedTarget = String(toStatus || '').trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(ALLOWED_TRANSITIONS, normalizedTarget)) {
    throw new WorkflowError(`Unsupported target status: ${toStatus}`, 400);
  }

  const alumni = await Alumni.findById(alumniId).select('+reviewHistory +correctionToken');
  if (!alumni) {
    throw new WorkflowError('Alumni not found', 404);
  }

  if (!canAccessInstitution(admin, alumni.institutionId)) {
    throw new WorkflowError('You do not have access to this institution record', 403);
  }

  const currentStatus = getEffectiveApprovalStatus(alumni);

  if (expectedStatus && String(expectedStatus).toUpperCase() !== currentStatus) {
    throw new WorkflowError(
      `Conflict: Application status is already ${currentStatus}, expected ${expectedStatus}`,
      409
    );
  }

  if (!ALLOWED_TRANSITIONS[currentStatus]?.has(normalizedTarget)) {
    throw new WorkflowError(
      `Invalid status transition from ${currentStatus} to ${normalizedTarget}`,
      400
    );
  }

  const cleanReason = String(reason || '').trim();
  if (
    (normalizedTarget === 'REJECTED' || normalizedTarget === 'CORRECTION_REQUIRED') &&
    cleanReason.length < 10
  ) {
    throw new WorkflowError(
      `${normalizedTarget === 'REJECTED' ? 'Rejection' : 'Correction'} reason must be at least 10 characters`,
      400
    );
  }

  // Atomic optimistic update check in DB so concurrent reviewers cannot apply conflicting decisions.
  // Also matches legacy documents that only have `status` (before `approvalStatus` was introduced).
  const expectedNormalized = expectedStatus
    ? String(expectedStatus).toUpperCase()
    : currentStatus;

  const legacyStatusForExpected =
    expectedNormalized === 'APPROVED'
      ? ALUMNI_STATUS.APPROVED
      : expectedNormalized === 'REJECTED'
        ? ALUMNI_STATUS.REJECTED
        : expectedNormalized === 'PENDING'
          ? ALUMNI_STATUS.PENDING
          : null;

  const statusMatchConditions = [{ approvalStatus: expectedNormalized }];
  if (legacyStatusForExpected) {
    statusMatchConditions.push({
      approvalStatus: { $in: [null, ''] },
      status: legacyStatusForExpected
    });
  }

  const statusMatchQuery = {
    _id: alumni._id,
    $or: statusMatchConditions
  };

  const setUpdate = {
    approvalStatus: normalizedTarget,
    status:
      normalizedTarget === 'APPROVED'
        ? ALUMNI_STATUS.APPROVED
        : normalizedTarget === 'REJECTED'
          ? ALUMNI_STATUS.REJECTED
          : ALUMNI_STATUS.PENDING
  };

  if (normalizedTarget === 'APPROVED') {
    setUpdate.approvedAt = new Date();
    setUpdate.approvedBy = admin.id;
    setUpdate.rejectionReason = '';
    setUpdate.correctionReason = '';
    setUpdate.correctionToken = '';
  } else if (normalizedTarget === 'REJECTED') {
    setUpdate.rejectionReason = cleanReason;
    setUpdate.correctionToken = '';
  } else if (normalizedTarget === 'CORRECTION_REQUIRED') {
    setUpdate.correctionReason = cleanReason;
    setUpdate.correctionToken = crypto.randomBytes(16).toString('hex');
  }

  const historyEntry = {
    fromStatus: currentStatus,
    toStatus: normalizedTarget,
    reason: cleanReason,
    reviewedBy: admin.id,
    reviewedByUsername: admin.username,
    reviewedAt: new Date()
  };

  const updated = await Alumni.findOneAndUpdate(
    statusMatchQuery,
    {
      $set: setUpdate,
      $push: { reviewHistory: historyEntry }
    },
    { new: true }
  );

  if (!updated) {
    throw new WorkflowError(
      'Conflict: Another administrator updated this application concurrently. Please refresh.',
      409
    );
  }

  const meta = ACTION_MAP[normalizedTarget];

  await logAuditEvent({
    req,
    admin,
    action: meta.auditAction,
    entityType: 'Alumni',
    entityId: updated._id,
    institutionId: updated.institutionId || null,
    summary: `${admin.username} transitioned ${updated.name} from ${currentStatus} to ${normalizedTarget}`,
    metadata: {
      fromStatus: currentStatus,
      toStatus: normalizedTarget,
      reason: cleanReason || undefined
    }
  });

  if (meta.notifEvent) {
    const message =
      normalizedTarget === 'APPROVED'
        ? `Congratulations ${updated.name}! Your alumni profile has been approved and published.`
        : normalizedTarget === 'CORRECTION_REQUIRED'
          ? `Correction requested for your alumni application: ${cleanReason}`
          : `Your alumni application was not approved. Reason: ${cleanReason}`;

    await notifyEvent({
      recipientEmail: updated.email,
      recipientAlumniId: updated._id,
      institutionId: updated.institutionId || null,
      eventType: meta.notifEvent,
      title: meta.notifTitle,
      message,
      destinationUrl: normalizedTarget === 'APPROVED' ? `/alumni/${updated.publicId || updated._id}` : '/contact',
      dedupeKey: `${meta.notifEvent}-${updated._id}-${historyEntry.reviewedAt.getTime()}`
    });
  }

  return updated;
};

module.exports = {
  WorkflowError,
  ALLOWED_TRANSITIONS,
  getEffectiveApprovalStatus,
  transitionApplicationStatus
};
