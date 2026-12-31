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

const departmentFacultySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  designation: { type: String, trim: true, default: '' },
  isHod: { type: Boolean, default: false },
  qualification: { type: String, trim: true, default: '' },
  specialization: { type: String, trim: true, default: '' }
}, { _id: true });

const hodSchema = new mongoose.Schema({
  name: { type: String, trim: true, default: '' },
  designation: { type: String, trim: true, default: '' },
  qualification: { type: String, trim: true, default: '' },
  experience: { type: String, trim: true, default: '' },
  specialization: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, default: '' },
  phone: { type: String, trim: true, default: '' },
  bio: { type: String, trim: true, default: '' },
  photo: { type: String, trim: true, default: '' }
}, { _id: false });

const laboratorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  tag: { type: String, trim: true, default: '' },
  description: { type: String, trim: true, default: '' },
  equipment: { type: [String], default: [] }
}, { _id: true });

const departmentSchema = new mongoose.Schema({
  institutionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    required: [true, 'Institution reference is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Department name is required'],
    trim: true
  },
  shortName: {
    type: String,
    trim: true,
    default: ''
  },
  slug: {
    type: String,
    required: [true, 'Department slug is required'],
    lowercase: true,
    trim: true
  },
  departmentCode: {
    type: String,
    trim: true,
    default: ''
  },
  regularProgramCode: {
    type: String,
    trim: true,
    default: ''
  },
  lateralProgramCode: {
    type: String,
    trim: true,
    default: ''
  },
  programCodeSourceLabel: {
    type: String,
    trim: true,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  courseType: {
    type: String,
    default: 'Diploma'
  },
  courseDuration: {
    type: Number,
    default: 3
  },
  establishedYear: {
    type: Number,
    default: null
  },
  introducedYear: {
    type: Number,
    default: null
  },
  intake: {
    type: Number,
    default: null
  },
  regularIntake: {
    type: Number,
    default: null
  },
  lateralIntake: {
    type: Number,
    default: null
  },
  totalIntake: {
    type: Number,
    default: null
  },
  admissionStatus: {
    type: String,
    enum: ['ACTIVE', 'UNCONFIRMED', 'HISTORICAL'],
    default: 'ACTIVE'
  },
  admissionStatusNote: {
    type: String,
    trim: true,
    default: ''
  },
  hodConfirmationStatus: {
    type: String,
    enum: ['CONFIRMED', 'NOT_CONFIRMED'],
    default: 'NOT_CONFIRMED'
  },
  headOfDepartment: {
    type: hodSchema,
    default: () => ({})
  },
  faculty: {
    type: [departmentFacultySchema],
    default: []
  },
  laboratories: {
    type: [laboratorySchema],
    default: []
  },
  verification: {
    type: verificationMetaSchema,
    default: () => ({})
  },
  historicalAliases: {
    type: [String],
    default: []
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  isAvailableForRegistration: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

departmentSchema.index({ institutionId: 1, slug: 1 }, { unique: true });

const Department = mongoose.model('Department', departmentSchema);

module.exports = Department;
