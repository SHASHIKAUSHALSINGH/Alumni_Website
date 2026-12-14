const mongoose = require('mongoose');

const eventRegistrationSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
    index: true
  },
  alumniId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Alumni',
    default: null
  },
  name: {
    type: String,
    required: [true, 'Participant name is required'],
    trim: true,
    maxlength: 120
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  batch: {
    type: String,
    trim: true,
    default: ''
  },
  department: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['REGISTERED', 'CANCELLED', 'ATTENDED'],
    default: 'REGISTERED',
    index: true
  },
  cancellationToken: {
    type: String,
    required: true,
    select: false
  },
  attendedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

eventRegistrationSchema.index(
  { eventId: 1, email: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['REGISTERED', 'ATTENDED'] } }
  }
);

const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);

module.exports = EventRegistration;
