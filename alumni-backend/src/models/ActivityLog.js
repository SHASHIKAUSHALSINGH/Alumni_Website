const mongoose = require('mongoose');

const AUDIT_ACTIONS = [
  'PROFILE_APPROVED',
  'PROFILE_REJECTED',
  'PROFILE_CORRECTION_REQUESTED',
  'PROFILE_UNDER_REVIEW',
  'PROFILE_CREATED',
  'PROFILE_EDITED',
  'PROFILE_HIDDEN',
  'PROFILE_RESTORED',
  'PROFILE_ARCHIVED',
  'PROFILE_FEATURED_UPDATED',
  'BULK_ADMIN_ACTION',
  'BULK_IMPORT_EXECUTED',
  'DATA_EXPORTED',
  'ADMIN_USER_CREATED',
  'ADMIN_USER_UPDATED',
  'PERMISSION_CHANGED',
  'INSTITUTION_CREATED',
  'INSTITUTION_UPDATED',
  'DEPARTMENT_CREATED',
  'DEPARTMENT_UPDATED',
  'CONTENT_MODERATED',
  'SETTINGS_UPDATED'
];

const activityLogSchema = new mongoose.Schema({
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null,
    index: true
  },
  actorUsername: {
    type: String,
    default: 'system'
  },
  actorRole: {
    type: String,
    default: ''
  },
  action: {
    type: String,
    required: true,
    index: true
  },
  entityType: {
    type: String,
    required: true,
    index: true
  },
  entityId: {
    type: String,
    default: '',
    index: true
  },
  institutionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    default: null,
    index: true
  },
  summary: {
    type: String,
    required: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipHash: {
    type: String,
    default: '',
    select: false
  }
}, {
  timestamps: true
});

activityLogSchema.index({ createdAt: -1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

module.exports = ActivityLog;
module.exports.AUDIT_ACTIONS = AUDIT_ACTIONS;
