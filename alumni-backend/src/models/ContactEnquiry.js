const mongoose = require('mongoose');

const ENQUIRY_CATEGORIES = [
  'GENERAL',
  'ALUMNI_REGISTRATION',
  'PROFILE_CORRECTION',
  'EVENTS',
  'OTHER'
];

const ENQUIRY_STATUSES = ['NEW', 'READ', 'RESOLVED'];

const contactEnquirySchema = new mongoose.Schema({
  institutionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    default: null,
    index: true
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true,
    maxlength: 150
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  category: {
    type: String,
    enum: ENQUIRY_CATEGORIES,
    default: 'GENERAL',
    index: true
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: 150
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true,
    maxlength: 2000
  },
  status: {
    type: String,
    enum: ENQUIRY_STATUSES,
    default: 'NEW',
    index: true
  },
  ipHash: {
    type: String,
    default: '',
    select: false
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

const ContactEnquiry = mongoose.model('ContactEnquiry', contactEnquirySchema);

module.exports = ContactEnquiry;
module.exports.ENQUIRY_CATEGORIES = ENQUIRY_CATEGORIES;
module.exports.ENQUIRY_STATUSES = ENQUIRY_STATUSES;
