const mongoose = require('mongoose');

const NOTIFICATION_EVENTS = [
  'REGISTRATION_RECEIVED',
  'REGISTRATION_APPROVED',
  'REGISTRATION_REJECTED',
  'CORRECTION_REQUESTED',
  'PROFILE_UPDATE_APPROVED',
  'PROFILE_UPDATE_REJECTED',
  'NEW_MENTORSHIP_REQUEST',
  'MENTORSHIP_ACCEPTED',
  'MENTORSHIP_DECLINED',
  'EVENT_REGISTRATION_CONFIRMED',
  'EVENT_REMINDER',
  'EVENT_CANCELLED',
  'OPPORTUNITY_PUBLISHED',
  'ACHIEVEMENT_PUBLISHED'
];

const notificationSchema = new mongoose.Schema({
  recipientEmail: {
    type: String,
    lowercase: true,
    trim: true,
    default: '',
    index: true
  },
  recipientAlumniId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alumni',
    default: null,
    index: true
  },
  forAdmin: {
    type: Boolean,
    default: false,
    index: true
  },
  institutionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    default: null,
    index: true
  },
  eventType: {
    type: String,
    enum: NOTIFICATION_EVENTS,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  destinationUrl: {
    type: String,
    default: ''
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  emailDeliveryStatus: {
    type: String,
    enum: ['SKIPPED_UNCONFIGURED', 'SENT', 'FAILED', 'DISABLED'],
    default: 'SKIPPED_UNCONFIGURED'
  },
  dedupeKey: {
    type: String,
    trim: true,
    index: { unique: true, sparse: true }
  }
}, {
  timestamps: true
});

notificationSchema.index({ createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
module.exports.NOTIFICATION_EVENTS = NOTIFICATION_EVENTS;
