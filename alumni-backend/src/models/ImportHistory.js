const mongoose = require('mongoose');

const importErrorRowSchema = new mongoose.Schema({
  rowNumber: { type: Number, required: true },
  name: { type: String, default: '' },
  email: { type: String, default: '' },
  reason: { type: String, required: true }
}, { _id: false });

const importHistorySchema = new mongoose.Schema({
  importedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true,
    index: true
  },
  importedByUsername: {
    type: String,
    default: ''
  },
  institutionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Institution',
    default: null,
    index: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileHash: {
    type: String,
    required: true,
    index: true
  },
  totalRows: {
    type: Number,
    default: 0
  },
  validRows: {
    type: Number,
    default: 0
  },
  insertedCount: {
    type: Number,
    default: 0
  },
  skippedDuplicateCount: {
    type: Number,
    default: 0
  },
  failedCount: {
    type: Number,
    default: 0
  },
  errorRows: {
    type: [importErrorRowSchema],
    default: []
  },
  status: {
    type: String,
    enum: ['COMPLETED', 'COMPLETED_WITH_ERRORS', 'FAILED'],
    default: 'COMPLETED'
  }
}, {
  timestamps: true
});

importHistorySchema.index({ createdAt: -1 });

const ImportHistory = mongoose.model('ImportHistory', importHistorySchema);

module.exports = ImportHistory;
