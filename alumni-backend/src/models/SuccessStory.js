const mongoose = require('mongoose');

const STORY_CATEGORIES = [
  'GOVERNMENT_JOB',
  'UPSC',
  'UPPSC',
  'SSC_JE',
  'PSU_SELECTION',
  'HIGHER_EDUCATION',
  'ENTREPRENEURSHIP',
  'CAREER_PROGRESSION',
  'AWARDS',
  'RESEARCH',
  'OTHER'
];

const successStorySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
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
    required: [true, 'Description is required'],
    trim: true,
    maxlength: 4000
  },
  category: {
    type: String,
    enum: STORY_CATEGORIES,
    required: true,
    index: true
  },
  alumniId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alumni',
    default: null,
    index: true
  },
  alumniName: {
    type: String,
    required: true,
    trim: true
  },
  alumniBatch: {
    type: String,
    trim: true,
    default: ''
  },
  submitterEmail: {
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
  departmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    default: null,
    index: true
  },
  achievementDate: {
    type: Date,
    default: Date.now
  },
  coverImage: {
    type: String,
    trim: true,
    default: ''
  },
  // Private verification document — never exposed publicly
  supportingDocumentUrl: {
    type: String,
    trim: true,
    default: '',
    select: false
  },
  approvalStatus: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'CORRECTION_REQUIRED', 'REJECTED'],
    default: 'PENDING',
    index: true
  },
  publicationStatus: {
    type: String,
    enum: ['DRAFT', 'PUBLISHED'],
    default: 'DRAFT',
    index: true
  },
  isFeatured: {
    type: Boolean,
    default: false,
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
  }
}, {
  timestamps: true
});

successStorySchema.index({ approvalStatus: 1, publicationStatus: 1, achievementDate: -1 });

const SuccessStory = mongoose.model('SuccessStory', successStorySchema);

module.exports = SuccessStory;
module.exports.STORY_CATEGORIES = STORY_CATEGORIES;
