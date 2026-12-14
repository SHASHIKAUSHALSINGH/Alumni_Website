const mongoose = require('mongoose');

const OPPORTUNITY_TYPES = [
  'FULL_TIME',
  'INTERNSHIP',
  'APPRENTICESHIP',
  'REFERRAL',
  'WALK_IN',
  'GOVERNMENT',
  'PSU'
];

const WORK_MODES = ['ONSITE', 'REMOTE', 'HYBRID'];

const reportSubSchema = new mongoose.Schema({
  reporterEmail: { type: String, trim: true, lowercase: true, default: '' },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const jobOpportunitySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Job title is required'],
    trim: true,
    maxlength: 160
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  company: {
    type: String,
    required: [true, 'Company / organization is required'],
    trim: true,
    maxlength: 160
  },
  opportunityType: {
    type: String,
    enum: OPPORTUNITY_TYPES,
    required: true,
    index: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: 5000
  },
  eligibleDepartments: {
    type: [String],
    default: []
  },
  eligibleGraduationYears: {
    type: [String],
    default: []
  },
  requiredExperience: {
    type: String,
    trim: true,
    default: ''
  },
  location: {
    type: String,
    trim: true,
    default: ''
  },
  workMode: {
    type: String,
    enum: WORK_MODES,
    default: 'ONSITE'
  },
  salaryRange: {
    type: String,
    trim: true,
    default: ''
  },
  applicationDeadline: {
    type: Date,
    required: [true, 'Application deadline is required'],
    index: true
  },
  applicationUrl: {
    type: String,
    required: [true, 'Application URL is required'],
    trim: true
  },
  postedByAlumniId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alumni',
    default: null
  },
  postedByName: {
    type: String,
    required: true,
    trim: true
  },
  postedByEmail: {
    type: String,
    lowercase: true,
    trim: true,
    default: '',
    select: false
  },
  institutionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    default: null,
    index: true
  },
  approvalStatus: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'CLOSED'],
    default: 'PENDING',
    index: true
  },
  reviewNote: {
    type: String,
    trim: true,
    default: ''
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    default: null
  },
  reviewedAt: {
    type: Date,
    default: null
  },
  reports: {
    type: [reportSubSchema],
    default: [],
    select: false
  },
  reportCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

jobOpportunitySchema.index({ approvalStatus: 1, applicationDeadline: 1 });

const JobOpportunity = mongoose.model('JobOpportunity', jobOpportunitySchema);

module.exports = JobOpportunity;
module.exports.OPPORTUNITY_TYPES = OPPORTUNITY_TYPES;
module.exports.WORK_MODES = WORK_MODES;
