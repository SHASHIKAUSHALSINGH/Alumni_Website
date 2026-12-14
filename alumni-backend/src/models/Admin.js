const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ADMIN_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  INSTITUTION_ADMIN: 'INSTITUTION_ADMIN',
  CONTENT_EDITOR: 'CONTENT_EDITOR'
};

const normalizeAdminRole = (role, assignedInstitutionIds = []) => {
  const upper = String(role || '').trim().toUpperCase();
  if (upper === 'SUPER_ADMIN') return ADMIN_ROLES.SUPER_ADMIN;
  if (upper === 'INSTITUTION_ADMIN') return ADMIN_ROLES.INSTITUTION_ADMIN;
  if (upper === 'CONTENT_EDITOR') return ADMIN_ROLES.CONTENT_EDITOR;
  if (upper === 'ADMIN') {
    return Array.isArray(assignedInstitutionIds) && assignedInstitutionIds.length > 0
      ? ADMIN_ROLES.INSTITUTION_ADMIN
      : ADMIN_ROLES.SUPER_ADMIN;
  }
  return ADMIN_ROLES.SUPER_ADMIN;
};

const adminSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [30, 'Username cannot exceed 30 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'CONTENT_EDITOR', 'super_admin', 'admin'],
    default: 'INSTITUTION_ADMIN'
  },
  assignedInstitutionIds: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Institution' }],
    default: []
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true
});

adminSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

adminSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const Admin = mongoose.model('Admin', adminSchema);

module.exports = Admin;
module.exports.ADMIN_ROLES = ADMIN_ROLES;
module.exports.normalizeAdminRole = normalizeAdminRole;
