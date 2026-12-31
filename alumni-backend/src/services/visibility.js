const { ALUMNI_STATUS } = require('../constants');

const VISIBILITY_STATUS = {
  PUBLISHED: 'PUBLISHED',
  HIDDEN: 'HIDDEN',
  ARCHIVED: 'ARCHIVED'
};

/**
 * Canonical MongoDB filter for publicly visible alumni records.
 * Compatible with both legacy `status: 'approved'` records (where `approvalStatus` may be absent)
 * and Phase 6 `approvalStatus: 'APPROVED'`. Explicitly excludes pending, under-review,
 * correction-required, rejected, hidden, and archived records.
 */
const publicAlumniFilter = () => ({
  status: ALUMNI_STATUS.APPROVED,
  approvalStatus: { $nin: ['PENDING', 'UNDER_REVIEW', 'CORRECTION_REQUIRED', 'REJECTED'] },
  visibilityStatus: { $nin: [VISIBILITY_STATUS.HIDDEN, VISIBILITY_STATUS.ARCHIVED] }
});

const PUBLIC_INTERNAL_EXCLUSION =
  '-normalizedEmail -photoPublicId -approvedBy -rejectionReason -correctionReason -correctionToken -reviewHistory -submissionKey -enrollmentNumber -__v';

const sanitizePublicAlumni = (doc) => {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const privacy = plain.privacySettings || {};

  // Always strip internal/admin-only fields
  delete plain.normalizedEmail;
  delete plain.photoPublicId;
  delete plain.approvedBy;
  delete plain.rejectionReason;
  delete plain.correctionReason;
  delete plain.correctionToken;
  delete plain.reviewHistory;
  delete plain.submissionKey;
  delete plain.enrollmentNumber;
  delete plain.__v;

  if (privacy.showEmail !== true) {
    delete plain.email;
  }

  if (privacy.showPhone !== true) {
    delete plain.phone;
    delete plain.mobile;
  }

  if (privacy.showCurrentCompany === false) {
    delete plain.company;
    delete plain.companyName;
    delete plain.currentCompany;
  }

  if (privacy.showLocation === false) {
    delete plain.location;
    delete plain.currentLocation;
    delete plain.currentCity;
    delete plain.state;
    delete plain.country;
    delete plain.hometown;
  }

  if (privacy.showSocialLinks === false) {
    delete plain.linkedin;
    delete plain.linkedinProfile;
    delete plain.linkedInUrl;
    delete plain.githubUrl;
    delete plain.portfolioUrl;
  }

  // Expose safe boolean `allowContactRequests` without leaking raw privacySettings object
  plain.allowContactRequests = Boolean(privacy.allowContactRequests);
  delete plain.privacySettings;
  return plain;
};

module.exports = {
  VISIBILITY_STATUS,
  publicAlumniFilter,
  PUBLIC_INTERNAL_EXCLUSION,
  sanitizePublicAlumni
};
