const mongoose = require('mongoose');

const EVENT_TYPES = [
  'ALUMNI_MEET',
  'BATCH_REUNION',
  'GUEST_LECTURE',
  'TECHNICAL_WORKSHOP',
  'PLACEMENT_DRIVE',
  'WEBINAR',
  'COLLEGE_CELEBRATION'
];

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
    maxlength: 180
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Event description is required'],
    trim: true,
    maxlength: 5000
  },
  institutionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    default: null,
    index: true
  },
  eventType: {
    type: String,
    enum: EVENT_TYPES,
    required: true,
    index: true
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required'],
    index: true
  },
  endDate: {
    type: Date,
    default: null
  },
  venue: {
    type: String,
    trim: true,
    default: ''
  },
  onlineMeetingInfo: {
    type: String,
    trim: true,
    default: ''
  },
  registrationDeadline: {
    type: Date,
    default: null
  },
  capacity: {
    type: Number,
    default: null,
    min: 1
  },
  registeredCount: {
    type: Number,
    default: 0,
    min: 0
  },
  coverImage: {
    type: String,
    trim: true,
    default: ''
  },
  pastEventGallery: {
    type: [{ url: String, caption: String }],
    default: []
  },
  registrationStatus: {
    type: String,
    enum: ['OPEN', 'CLOSED', 'CANCELLED'],
    default: 'OPEN',
    index: true
  },
  publicationStatus: {
    type: String,
    enum: ['DRAFT', 'PUBLISHED'],
    default: 'PUBLISHED',
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  }
}, {
  timestamps: true
});

eventSchema.index({ publicationStatus: 1, startDate: 1 });

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;
module.exports.EVENT_TYPES = EVENT_TYPES;
