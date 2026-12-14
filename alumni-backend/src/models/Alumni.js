const crypto = require('crypto');
const mongoose = require('mongoose');

const PUBLIC_ID_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

const EMPLOYMENT_SECTORS = [
  'GOVERNMENT',
  'PSU',
  'PRIVATE',
  'BUSINESS',
  'SELF_EMPLOYED',
  'HIGHER_EDUCATION',
  'JOB_SEEKING',
  'RETIRED',
  'OTHER'
];

const APPROVAL_STATUSES = [
  'PENDING',
  'UNDER_REVIEW',
  'CORRECTION_REQUIRED',
  'APPROVED',
  'REJECTED'
];

const VISIBILITY_STATUSES = ['PUBLISHED', 'HIDDEN', 'ARCHIVED'];
const CLAIM_STATUSES = ['UNCLAIMED', 'CLAIM_PENDING', 'CLAIMED'];
const REGISTRATION_SOURCES = ['SELF_REGISTERED', 'BULK_IMPORT', 'ADMIN_CREATED'];

const MENTORSHIP_TOPICS = [
  'CAREER_GUIDANCE',
  'GOVERNMENT_EXAMS',
  'HIGHER_EDUCATION',
  'INTERVIEW_PREPARATION',
  'RESUME_REVIEW',
  'TECHNICAL_SKILLS',
  'ENTREPRENEURSHIP',
  'JOB_REFERRALS'
];

const generatePublicId = (length = 10) => {
  let result = '';
  while (result.length < length) {
    const bytes = crypto.randomBytes(length * 2);
    for (let i = 0; i < bytes.length && result.length < length; i += 1) {
      if (bytes[i] < 252) {
        result += PUBLIC_ID_ALPHABET[bytes[i] % 36];
      }
    }
  }
  return result;
};

const experienceSubSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  company: { type: String, required: true, trim: true },
  sector: { type: String, trim: true, default: '' },
  location: { type: String, trim: true, default: '' },
  startYear: { type: Number },
  endYear: { type: Number },
  isCurrent: { type: Boolean, default: false },
  description: { type: String, trim: true, default: '' }
}, { _id: true });

const higherEducationSubSchema = new mongoose.Schema({
  degree: { type: String, required: true, trim: true },
  university: { type: String, required: true, trim: true },
  specialization: { type: String, trim: true, default: '' },
  startYear: { type: Number },
  completionYear: { type: Number }
}, { _id: true });

const reviewHistorySubSchema = new mongoose.Schema({
  fromStatus: { type: String, default: '' },
  toStatus: { type: String, required: true },
  reason: { type: String, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', default: null },
  reviewedByUsername: { type: String, default: '' },
  reviewedAt: { type: Date, default: Date.now }
}, { _id: false });

const alumniSchema = new mongoose.Schema({
  // IDENTITY
  publicId: {
    type: String,
    trim: true,
    lowercase: true,
    index: { unique: true, sparse: true }
  },
  firstName: {
    type: String,
    trim: true
  },
  lastName: {
    type: String,
    trim: true
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  fullName: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  normalizedEmail: {
    type: String,
    lowercase: true,
    trim: true,
    index: true
  },
  phone: {
    type: String,
    trim: true
  },
  mobile: {
    type: String,
    trim: true
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  photo: {
    type: String,
    default: ''
  },
  photoUrl: {
    type: String,
    default: ''
  },
  photoPublicId: {
    type: String,
    default: ''
  },

  // ACADEMIC INFORMATION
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
  enrollmentNumber: {
    type: String,
    trim: true,
    default: ''
  },
  admissionYear: {
    type: Number
  },
  batch: {
    type: String,
    required: [true, 'Batch/Year is required']
  },
  passoutYear: {
    type: Number,
    index: true
  },
  graduationYear: {
    type: Number,
    index: true
  },
  academicStatus: {
    type: String,
    enum: ['GRADUATED', 'CURRENT_STUDENT'],
    default: 'GRADUATED'
  },
  expectedGraduationYear: {
    type: Number
  },
  department: {
    type: String,
    required: [true, 'Department is required']
  },
  branch: {
    type: String,
    index: true
  },

  // PROFESSIONAL INFORMATION
  currentStatus: {
    type: String,
    index: true
  },
  employmentStatus: {
    type: String,
    trim: true,
    default: ''
  },
  isCurrentlyEmployed: {
    type: Boolean,
    default: false
  },
  employmentType: {
    type: String,
    enum: [...EMPLOYMENT_SECTORS, null],
    default: null
  },
  employmentSector: {
    type: String,
    enum: [...EMPLOYMENT_SECTORS, null],
    default: null,
    index: true
  },
  industry: {
    type: String,
    trim: true,
    default: ''
  },
  role: {
    type: String,
    trim: true
  },
  jobTitle: {
    type: String,
    trim: true
  },
  currentDesignation: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true
  },
  companyName: {
    type: String,
    trim: true
  },
  currentCompany: {
    type: String,
    trim: true
  },
  institutionName: {
    type: String,
    trim: true
  },
  location: {
    type: String,
    trim: true
  },
  currentLocation: {
    type: String,
    trim: true
  },
  currentCity: {
    type: String,
    trim: true
  },
  state: {
    type: String,
    trim: true,
    default: ''
  },
  country: {
    type: String,
    trim: true,
    default: 'India'
  },
  hometown: {
    type: String,
    trim: true
  },
  professionalExperience: {
    type: [experienceSubSchema],
    default: []
  },

  // HIGHER EDUCATION
  higherEducation: {
    type: [higherEducationSubSchema],
    default: []
  },

  // SOCIAL INFORMATION
  linkedin: {
    type: String,
    trim: true
  },
  linkedinProfile: {
    type: String,
    trim: true
  },
  linkedInUrl: {
    type: String,
    trim: true
  },
  githubUrl: {
    type: String,
    trim: true,
    default: ''
  },
  portfolioUrl: {
    type: String,
    trim: true,
    default: ''
  },
  bio: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ''
  },
  biography: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ''
  },
  skills: {
    type: [String],
    default: []
  },
  displayHeadline: {
    type: String,
    default: ''
  },

  // CONTRIBUTION & MENTORSHIP
  availableForMentorship: {
    type: Boolean,
    default: false,
    index: true
  },
  availableForReferrals: {
    type: Boolean,
    default: false,
    index: true
  },
  mentorshipTopics: {
    type: [String],
    default: []
  },
  mentorshipPreferences: {
    availability: { type: String, trim: true, default: '' },
    preferredContactMethod: { type: String, trim: true, default: 'PLATFORM' },
    maxActiveRequests: { type: Number, default: 3, min: 1, max: 50 },
    isPaused: { type: Boolean, default: false }
  },
  availableForGuestLecture: {
    type: Boolean,
    default: false
  },

  // PROFILE MANAGEMENT & LIFECYCLE (Phase 6)
  registrationSource: {
    type: String,
    enum: REGISTRATION_SOURCES,
    default: 'SELF_REGISTERED',
    index: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    index: true
  },
  approvalStatus: {
    type: String,
    enum: APPROVAL_STATUSES,
    default: 'PENDING',
    index: true
  },
  visibilityStatus: {
    type: String,
    enum: VISIBILITY_STATUSES,
    default: 'PUBLISHED',
    index: true
  },
  accountClaimStatus: {
    type: String,
    enum: CLAIM_STATUSES,
    default: 'UNCLAIMED',
    index: true
  },
  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },
  featuredOrder: {
    type: Number,
    default: 999
  },
  submissionKey: {
    type: String,
    trim: true,
    index: { unique: true, sparse: true },
    select: false
  },
  correctionToken: {
    type: String,
    trim: true,
    select: false
  },
  privacySettings: {
    showEmail: { type: Boolean, default: false },
    showPhone: { type: Boolean, default: false },
    showCurrentCompany: { type: Boolean, default: true },
    showLocation: { type: Boolean, default: true },
    showSocialLinks: { type: Boolean, default: true },
    allowContactRequests: { type: Boolean, default: false }
  },
  rejectionReason: {
    type: String
  },
  correctionReason: {
    type: String
  },
  reviewHistory: {
    type: [reviewHistorySubSchema],
    default: [],
    select: false
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  approvedAt: {
    type: Date
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  }
}, {
  timestamps: true
});

alumniSchema.pre('save', function () {
  if (!this.publicId) {
    this.publicId = generatePublicId(10);
  }

  if (this.firstName || this.lastName) {
    const combined = `${this.firstName || ''} ${this.lastName || ''}`.trim();
    if (combined && !this.name) this.name = combined;
    if (combined && !this.fullName) this.fullName = combined;
  }

  if (this.fullName && !this.name) this.name = this.fullName;
  if (this.name && !this.fullName) this.fullName = this.name;

  if (this.email) {
    this.normalizedEmail = this.email.trim().toLowerCase();
  }

  if (this.mobile && !this.phone) this.phone = this.mobile;
  if (this.phone && !this.mobile) this.mobile = this.phone;

  // Graduation year / batch sync
  if (this.graduationYear && !this.passoutYear) this.passoutYear = this.graduationYear;
  if (this.passoutYear && !this.batch) this.batch = String(this.passoutYear);
  if (this.batch && !this.passoutYear) this.passoutYear = Number(this.batch) || null;
  if (this.passoutYear && !this.graduationYear) this.graduationYear = this.passoutYear;

  if (this.branch && !this.department) this.department = this.branch;
  if (this.department && !this.branch) this.branch = this.department;

  // Designation sync
  const primaryRole = this.currentDesignation || this.role || this.jobTitle || '';
  if (primaryRole) {
    if (!this.role) this.role = primaryRole;
    if (!this.jobTitle) this.jobTitle = primaryRole;
    if (!this.currentDesignation) this.currentDesignation = primaryRole;
  }

  // Company sync
  const primaryCompany = this.currentCompany || this.company || this.companyName || '';
  if (primaryCompany) {
    if (!this.company) this.company = primaryCompany;
    if (!this.companyName) this.companyName = primaryCompany;
    if (!this.currentCompany) this.currentCompany = primaryCompany;
  }

  // Employment sector sync
  if (this.employmentSector && !this.employmentType) this.employmentType = this.employmentSector;
  if (this.employmentType && !this.employmentSector) this.employmentSector = this.employmentType;

  if (this.employmentStatus && !this.currentStatus) this.currentStatus = this.employmentStatus;
  if (this.currentStatus && !this.employmentStatus) this.employmentStatus = this.currentStatus;

  // Location / City sync
  const primaryLoc = this.currentCity || this.location || this.currentLocation || '';
  if (primaryLoc) {
    if (!this.location) this.location = primaryLoc;
    if (!this.currentLocation) this.currentLocation = primaryLoc;
    if (!this.currentCity) this.currentCity = primaryLoc;
  }

  // LinkedIn sync
  const primaryLinkedin = this.linkedInUrl || this.linkedin || this.linkedinProfile || '';
  if (primaryLinkedin) {
    if (!this.linkedin) this.linkedin = primaryLinkedin;
    if (!this.linkedinProfile) this.linkedinProfile = primaryLinkedin;
    if (!this.linkedInUrl) this.linkedInUrl = primaryLinkedin;
  }

  // Photo sync
  const primaryPhoto = this.profilePhoto || this.photoUrl || this.photo || '';
  if (primaryPhoto) {
    if (!this.photo) this.photo = primaryPhoto;
    if (!this.photoUrl) this.photoUrl = primaryPhoto;
    if (!this.profilePhoto) this.profilePhoto = primaryPhoto;
  }

  if (this.biography && !this.bio) this.bio = this.biography;
  if (this.bio && !this.biography) this.biography = this.bio;

  // Bidirectional sync between Phase 6 `approvalStatus` and legacy `status`
  if (this.isModified('approvalStatus') && this.approvalStatus) {
    if (this.approvalStatus === 'APPROVED') this.status = 'approved';
    else if (this.approvalStatus === 'REJECTED') this.status = 'rejected';
    else this.status = 'pending';
  } else if (this.isModified('status') || this.isNew) {
    if (this.status === 'approved') this.approvalStatus = 'APPROVED';
    else if (this.status === 'rejected') this.approvalStatus = 'REJECTED';
    else if (!['UNDER_REVIEW', 'CORRECTION_REQUIRED'].includes(this.approvalStatus)) {
      this.approvalStatus = 'PENDING';
    }
  }
});

// Indexes for search & directory performance
alumniSchema.index({ name: 'text', company: 'text', role: 'text', location: 'text', displayHeadline: 'text' });
alumniSchema.index({ batch: 1 });
alumniSchema.index({ department: 1 });
alumniSchema.index({ status: 1, visibilityStatus: 1 });
alumniSchema.index({ approvalStatus: 1, visibilityStatus: 1 });
alumniSchema.index({ batch: 1, department: 1, status: 1 });
alumniSchema.index({ institutionId: 1, departmentId: 1, status: 1 });
alumniSchema.index({ isFeatured: 1, featuredOrder: 1 });

const Alumni = mongoose.model('Alumni', alumniSchema);

module.exports = Alumni;
module.exports.generatePublicId = generatePublicId;
module.exports.EMPLOYMENT_SECTORS = EMPLOYMENT_SECTORS;
module.exports.APPROVAL_STATUSES = APPROVAL_STATUSES;
module.exports.VISIBILITY_STATUSES = VISIBILITY_STATUSES;
module.exports.CLAIM_STATUSES = CLAIM_STATUSES;
module.exports.REGISTRATION_SOURCES = REGISTRATION_SOURCES;
module.exports.MENTORSHIP_TOPICS = MENTORSHIP_TOPICS;
