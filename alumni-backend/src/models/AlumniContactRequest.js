const mongoose = require('mongoose');

const alumniContactRequestSchema = new mongoose.Schema({
  targetAlumniId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alumni',
    required: true,
    index: true
  },
  senderName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  senderEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 160
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1500
  },
  status: {
    type: String,
    enum: ['PENDING', 'FORWARDED', 'CLOSED'],
    default: 'PENDING'
  }
}, {
  timestamps: true
});

const AlumniContactRequest = mongoose.model('AlumniContactRequest', alumniContactRequestSchema);

module.exports = AlumniContactRequest;
