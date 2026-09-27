const mongoose = require('mongoose');

const alumniSchema = new mongoose.Schema({
  // Names (supports both 'name' and 'fullName')
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  fullName: {
    type: String,
    trim: true,
  },

  // Contact Info
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
  },
  phone: {
    type: String,
    trim: true,
  },
  mobile: {
    type: String,
    trim: true,
  },

  // Academic Details
  batch: {
    type: String,
    required: [true, 'Batch/Year is required'],
  },
  passoutYear: {
    type: Number,
    index: true,
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
  },
  branch: {
    type: String,
    index: true,
  },

  // Status & Employment details
  currentStatus: {
    type: String,
    index: true,
  },
  isCurrentlyEmployed: {
    type: Boolean,
    default: false,
  },
  employmentType: {
    type: String,
    enum: ['GOVERNMENT', 'PRIVATE', 'BUSINESS', null],
    default: null,
  },
  role: {
    type: String,
    trim: true,
  },
  jobTitle: {
    type: String,
    trim: true,
  },
  company: {
    type: String,
    trim: true,
  },
  companyName: {
    type: String,
    trim: true,
  },
  institutionName: {
    type: String,
    trim: true,
  },

  // Location
  location: {
    type: String,
    trim: true,
  },
  currentLocation: {
    type: String,
    trim: true,
  },
  hometown: {
    type: String,
    trim: true,
  },

  // Links & Media
  linkedin: {
    type: String,
    trim: true,
  },
  linkedinProfile: {
    type: String,
    trim: true,
  },
  photo: {
    type: String,
    default: '',
  },
  photoUrl: {
    type: String,
    default: '',
  },
  photoPublicId: {
    type: String,
    default: '',
  },

  // Headline
  displayHeadline: {
    type: String,
    default: '',
  },

  // Approval Status
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  rejectionReason: {
    type: String,
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
  approvedAt: {
    type: Date,
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
  },
}, {
  timestamps: true,
});

// Sync aliases pre-save
alumniSchema.pre('save', function() {
  if (this.fullName && !this.name) this.name = this.fullName;
  if (this.name && !this.fullName) this.fullName = this.name;

  if (this.mobile && !this.phone) this.phone = this.mobile;
  if (this.phone && !this.mobile) this.mobile = this.phone;

  if (this.passoutYear && !this.batch) this.batch = String(this.passoutYear);
  if (this.batch && !this.passoutYear) this.passoutYear = Number(this.batch) || null;

  if (this.branch && !this.department) this.department = this.branch;
  if (this.department && !this.branch) this.branch = this.department;

  if (this.jobTitle && !this.role) this.role = this.jobTitle;
  if (this.role && !this.jobTitle) this.jobTitle = this.role;

  if (this.companyName && !this.company) this.company = this.companyName;
  if (this.company && !this.companyName) this.companyName = this.company;

  if (this.currentLocation && !this.location) this.location = this.currentLocation;
  if (this.location && !this.currentLocation) this.currentLocation = this.location;

  if (this.linkedinProfile && !this.linkedin) this.linkedin = this.linkedinProfile;
  if (this.linkedin && !this.linkedinProfile) this.linkedinProfile = this.linkedin;

  if (this.photoUrl && !this.photo) this.photo = this.photoUrl;
  if (this.photo && !this.photoUrl) this.photoUrl = this.photo;
});

// Indexes for search optimization
alumniSchema.index({ name: 'text', company: 'text', role: 'text', location: 'text', displayHeadline: 'text' });
alumniSchema.index({ batch: 1 });
alumniSchema.index({ department: 1 });
alumniSchema.index({ status: 1 });
alumniSchema.index({ batch: 1, department: 1, status: 1 });

const Alumni = mongoose.model('Alumni', alumniSchema);

module.exports = Alumni;
