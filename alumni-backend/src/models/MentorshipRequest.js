const mongoose = require('mongoose');
const { MENTORSHIP_TOPICS } = require('./Alumni');

const MENTORSHIP_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'DECLINED',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED'
];

const mentorshipRequestSchema = new mongoose.Schema({
  mentorAlumniId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alumni',
    required: true,
    index: true
  },
  institutionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    default: null,
    index: true
  },
  requesterName: {
    type: String,
    required: [true, 'Your name is required'],
    trim: true,
    maxlength: 120
  },
  requesterEmail: {
    type: String,
    required: [true, 'Your email is required'],
    lowercase: true,
    trim: true
  },
  requesterPhone: {
    type: String,
    trim: true,
    default: ''
  },
  requesterType: {
    type: String,
    enum: ['STUDENT', 'ALUMNI'],
    default: 'STUDENT'
  },
  requesterBatch: {
    type: String,
    trim: true,
    default: ''
  },
  requesterDepartment: {
    type: String,
    trim: true,
    default: ''
  },
  topic: {
    type: String,
    enum: MENTORSHIP_TOPICS,
    required: true
  },
  message: {
    type: String,
    required: [true, 'Please describe how the mentor can help you'],
    trim: true,
    maxlength: 1500
  },
  status: {
    type: String,
    enum: MENTORSHIP_STATUSES,
    default: 'PENDING',
    index: true
  },
  responseNote: {
    type: String,
    trim: true,
    default: ''
  },
  isReportedAbuse: {
    type: Boolean,
    default: false
  },
  abuseReason: {
    type: String,
    trim: true,
    default: ''
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  }
}, {
  timestamps: true
});

mentorshipRequestSchema.index(
  { mentorAlumniId: 1, requesterEmail: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['PENDING', 'ACCEPTED'] } }
  }
);

const MentorshipRequest = mongoose.model('MentorshipRequest', mentorshipRequestSchema);

module.exports = MentorshipRequest;
module.exports.MENTORSHIP_STATUSES = MENTORSHIP_STATUSES;
