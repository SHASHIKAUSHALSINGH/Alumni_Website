const mongoose = require('mongoose');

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
    type: Number
  },
  intake: {
    type: Number
  },
  headOfDepartment: {
    type: hodSchema,
    default: () => ({})
  },
  laboratories: {
    type: [laboratorySchema],
    default: []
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
