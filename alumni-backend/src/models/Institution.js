const mongoose = require('mongoose');

const verificationMetaSchema = new mongoose.Schema({
  sourceUrls: { type: [String], default: [] },
  verifiedAt: { type: String, trim: true, default: '' },
  verificationStatus: {
    type: String,
    enum: ['VERIFIED', 'PARTIAL', 'UNCONFIRMED'],
    default: 'VERIFIED'
  },
  notes: { type: [String], default: [] }
}, { _id: false });

const principalSchema = new mongoose.Schema({
  name: { type: String, trim: true, default: '' },
  title: { type: String, trim: true, default: '' },
  qualification: { type: String, trim: true, default: '' },
  specialization: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  joining: { type: String, trim: true, default: '' },
  experience: { type: String, trim: true, default: '' },
  bio: { type: String, trim: true, default: '' },
  photo: { type: String, trim: true, default: '' }
}, { _id: false });

const facilitySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, trim: true, default: 'Academic' },
  description: { type: String, trim: true, default: '' },
  capacity: { type: String, trim: true, default: '' }
}, { _id: true });

const milestoneSchema = new mongoose.Schema({
  year: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' }
}, { _id: true });

const campusImageSchema = new mongoose.Schema({
  url: { type: String, required: true, trim: true },
  title: { type: String, trim: true, default: '' },
  category: { type: String, trim: true, default: 'campus' }
}, { _id: true });

const facultyMemberSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  designation: { type: String, trim: true, default: '' },
  departmentSlug: { type: String, trim: true, default: '' },
  isHod: { type: Boolean, default: false },
  qualification: { type: String, trim: true, default: '' },
  experience: { type: String, trim: true, default: '' },
  subjects: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, default: '' },
  photo: { type: String, trim: true, default: '' }
}, { _id: true });

const institutionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Institution name is required'],
    trim: true
  },
  shortName: {
    type: String,
    required: [true, 'Short name is required'],
    trim: true
  },
  slug: {
    type: String,
    required: [true, 'Institution slug is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  legacyKey: {
    type: String,
    trim: true,
    default: ''
  },
  institutionCode: {
    type: String,
    trim: true,
    default: ''
  },
  institutionType: {
    type: String,
    trim: true,
    default: 'Government institute'
  },
  heroTagline: {
    type: String,
    trim: true,
    default: ''
  },
  locationLabel: {
    type: String,
    trim: true,
    default: ''
  },
  addressNote: {
    type: String,
    trim: true,
    default: ''
  },
  reportedFacultyStaffCount: {
    type: Number,
    default: null
  },
  coreDepartmentCount: {
    type: Number,
    default: null
  },
  publishedSeatIntake: {
    total: { type: Number, default: null },
    regular: { type: Number, default: null },
    lateral: { type: Number, default: null }
  },
  logo: {
    type: String,
    default: ''
  },
  establishedYear: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  history: {
    type: String,
    default: ''
  },
  principalDetails: {
    type: principalSchema,
    default: () => ({})
  },
  affiliation: {
    type: String,
    default: 'Board of Technical Education, Uttar Pradesh (BTEUP), Lucknow'
  },
  approvalDetails: {
    type: String,
    default: 'Approved by All India Council for Technical Education (AICTE), New Delhi'
  },
  address: {
    type: String,
    default: ''
  },
  district: {
    type: String,
    default: ''
  },
  state: {
    type: String,
    default: ''
  },
  postalCode: {
    type: String,
    default: ''
  },
  contactEmail: {
    type: String,
    trim: true,
    default: ''
  },
  contactPhone: {
    type: String,
    trim: true,
    default: ''
  },
  officeHours: {
    type: String,
    trim: true,
    default: ''
  },
  website: {
    type: String,
    trim: true,
    default: ''
  },
  googleMapsUrl: {
    type: String,
    trim: true,
    default: ''
  },
  socialLinks: {
    facebook: { type: String, default: '' },
    twitter: { type: String, default: '' },
    linkedin: { type: String, default: '' },
    instagram: { type: String, default: '' },
    youtube: { type: String, default: '' }
  },
  campusImages: {
    type: [campusImageSchema],
    default: []
  },
  facilities: {
    type: [facilitySchema],
    default: []
  },
  milestones: {
    type: [milestoneSchema],
    default: []
  },
  faculty: {
    type: [facultyMemberSchema],
    default: []
  },
  verification: {
    type: verificationMetaSchema,
    default: () => ({})
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true
});

const Institution = mongoose.model('Institution', institutionSchema);

module.exports = Institution;
