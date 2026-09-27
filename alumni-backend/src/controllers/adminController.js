const jwt = require('jsonwebtoken');
const xlsx = require('xlsx');
const Admin = require('../models/Admin');
const Alumni = require('../models/Alumni');
const { adminLoginSchema, rejectSchema } = require('../middleware/validate');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS, ERROR_MESSAGES, ALUMNI_STATUS } = require('../constants');
const { uploadToCloudinary } = require('../config/cloudinary');

// Government/PSU keywords detection
const GOVT_KEYWORDS = [
  'pwd', 'uppwd', 'railway', 'loco pilot', 'uppcl', 'cpwd', 
  'coal india', 'ccl', 'drdo', 'isro', 'pgcil', 'hal', 'police', 'govt', 'government'
];

function sanitizeString(val) {
  if (!val) return '';
  const str = String(val).trim();
  const lower = str.toLowerCase();
  if (['nan', 'null', 'na', 'n/a', 'none', 'no', '-', '.'].includes(lower)) {
    return '';
  }
  return str;
}

function formatGoogleDriveUrl(url) {
  if (!url) return '';
  if (url.includes('lh3.googleusercontent.com')) return url;
  
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return `https://lh3.googleusercontent.com/d/${match[1]}`;
  }
  return url;
}

/**
 * Admin login
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const { error } = adminLoginSchema.validate({ username, password });
    if (error) {
      return sendError(res, error.details[0].message, HTTP_STATUS.BAD_REQUEST);
    }

    const admin = await Admin.findOne({ username }).select('+password');
    if (!admin) {
      return sendError(res, ERROR_MESSAGES.INVALID_CREDENTIALS, HTTP_STATUS.UNAUTHORIZED);
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return sendError(res, ERROR_MESSAGES.INVALID_CREDENTIALS, HTTP_STATUS.UNAUTHORIZED);
    }

    await Admin.updateOne({ _id: admin._id }, { lastLogin: new Date() });

    const token = jwt.sign(
      { id: admin._id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return sendSuccess(res, {
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role
      }
    }, HTTP_STATUS.OK, 'Login successful');
  } catch (error) {
    console.error('Login error:', error);
    return sendError(res, ERROR_MESSAGES.LOGIN_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Verify admin token
 */
const verifyToken = (req, res) => {
  return sendSuccess(res, {
    valid: true,
    admin: req.admin
  });
};

/**
 * Admin dashboard statistics
 */
const getAdminStats = async (req, res) => {
  try {
    const [
      totalApproved,
      totalPending,
      totalRejected,
      recentSubmissions,
      batchStats,
      departmentStats
    ] = await Promise.all([
      Alumni.countDocuments({ status: ALUMNI_STATUS.APPROVED }),
      Alumni.countDocuments({ status: ALUMNI_STATUS.PENDING }),
      Alumni.countDocuments({ status: ALUMNI_STATUS.REJECTED }),
      Alumni.find({ status: ALUMNI_STATUS.PENDING })
        .sort({ submittedAt: -1 })
        .limit(5)
        .select('name email batch department submittedAt'),
      Alumni.aggregate([
        { $match: { status: ALUMNI_STATUS.APPROVED } },
        { $group: { _id: '$batch', count: { $sum: 1 } } },
        { $sort: { _id: -1 } },
        { $limit: 10 }
      ]),
      Alumni.aggregate([
        { $match: { status: ALUMNI_STATUS.APPROVED } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    return sendSuccess(res, {
      totalApproved,
      totalPending,
      totalRejected,
      total: totalApproved + totalPending + totalRejected,
      recentSubmissions,
      batchStats: batchStats.map(b => ({ batch: b._id, count: b.count })),
      departmentStats: departmentStats.map(d => ({ department: d._id, count: d.count }))
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return sendError(res, 'Failed to fetch statistics', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Get pending alumni submissions
 */
const getPendingAlumni = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [alumni, total] = await Promise.all([
      Alumni.find({ status: ALUMNI_STATUS.PENDING })
        .sort({ submittedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Alumni.countDocuments({ status: ALUMNI_STATUS.PENDING })
    ]);

    return sendSuccess(res, alumni, HTTP_STATUS.OK, null, {
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error fetching pending:', error);
    return sendError(res, 'Failed to fetch pending submissions', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Get all alumni (admin view)
 */
const getAllAlumni = async (req, res) => {
  try {
    const { page, limit, status, batch, department } = req.query;

    const query = {};
    if (status && status !== 'all') query.status = status;
    if (batch && batch !== 'All Batches') query.batch = batch;
    if (department && department !== 'All Departments') query.department = department;

    const pageNum = parseInt(page) || 1;
    // When limit is omitted, 'all', or '0', return all matching records
    const isLimitAll = !limit || limit === 'all' || limit === '0';
    const limitNum = isLimitAll ? 0 : parseInt(limit);

    let alumniQuery = Alumni.find(query).sort({ createdAt: -1 });

    if (limitNum > 0) {
      const skip = (pageNum - 1) * limitNum;
      alumniQuery = alumniQuery.skip(skip).limit(limitNum);
    }

    const [alumni, total] = await Promise.all([
      alumniQuery,
      Alumni.countDocuments(query)
    ]);

    return sendSuccess(res, alumni, HTTP_STATUS.OK, null, {
      total,
      page: pageNum,
      pages: limitNum > 0 ? Math.ceil(total / limitNum) : 1,
      limit: limitNum > 0 ? limitNum : total
    });
  } catch (error) {
    console.error('Error fetching all alumni:', error);
    return sendError(res, ERROR_MESSAGES.FETCH_ALUMNI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Approve pending alumni
 */
const approveAlumni = async (req, res) => {
  try {
    const alumni = await Alumni.findById(req.params.id);
    
    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    if (alumni.status === ALUMNI_STATUS.APPROVED) {
      return sendError(res, 'Alumni is already approved', HTTP_STATUS.BAD_REQUEST);
    }

    alumni.status = ALUMNI_STATUS.APPROVED;
    alumni.approvedAt = new Date();
    alumni.approvedBy = req.admin.id;
    alumni.rejectionReason = undefined;
    
    await alumni.save();

    return sendSuccess(res, alumni, HTTP_STATUS.OK, 'Alumni approved successfully');
  } catch (error) {
    console.error('Error approving alumni:', error);
    return sendError(res, ERROR_MESSAGES.APPROVE_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Reject pending alumni
 */
const rejectAlumni = async (req, res) => {
  try {
    const { reason } = req.body;

    const { error } = rejectSchema.validate({ reason });
    if (error) {
      return sendError(res, error.details[0].message, HTTP_STATUS.BAD_REQUEST);
    }

    const alumni = await Alumni.findById(req.params.id);
    
    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    alumni.status = ALUMNI_STATUS.REJECTED;
    alumni.rejectionReason = reason;
    
    await alumni.save();

    return sendSuccess(res, alumni, HTTP_STATUS.OK, 'Alumni rejected');
  } catch (error) {
    console.error('Error rejecting alumni:', error);
    return sendError(res, ERROR_MESSAGES.REJECT_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Update alumni profile by ID
 */
const updateAlumni = async (req, res) => {
  try {
    const updates = req.body;
    
    const alumni = await Alumni.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    return sendSuccess(res, alumni, HTTP_STATUS.OK, 'Alumni updated successfully');
  } catch (error) {
    console.error('Error updating alumni:', error);
    return sendError(res, ERROR_MESSAGES.UPDATE_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Delete alumni profile by ID
 */
const deleteAlumni = async (req, res) => {
  try {
    const alumni = await Alumni.findByIdAndDelete(req.params.id);

    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    return sendSuccess(res, null, HTTP_STATUS.OK, 'Alumni deleted successfully');
  } catch (error) {
    console.error('Error deleting alumni:', error);
    return sendError(res, ERROR_MESSAGES.DELETE_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Bulk Upload Alumni from Excel / CSV
 */
const bulkUploadAlumni = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 'Please upload an Excel (.xlsx/.xls) or CSV file', HTTP_STATUS.BAD_REQUEST);
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const rawRows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    // Normalize all column keys to lowercase + trimmed for flexible matching
    const sheetData = rawRows.map((row) => {
      const normalized = {};
      for (const key of Object.keys(row)) {
        normalized[key.trim().toLowerCase()] = row[key];
      }
      return normalized;
    });

    // Log actual column names from first row for debugging
    if (sheetData.length > 0) {
      console.log('📋 Excel columns detected:', Object.keys(sheetData[0]).join(' | '));
    }
    console.log(`📊 Processing ${sheetData.length} bulk upload records...`);

    // Helper: pick first non-empty value from a list of possible normalized keys
    const col = (row, ...keys) => {
      for (const key of keys) {
        const val = row[key.trim().toLowerCase()];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
      return '';
    };

    let insertedCount = 0;
    let updatedCount = 0;
    const errors = [];

    const BATCH_SIZE = 10;
    for (let i = 0; i < sheetData.length; i += BATCH_SIZE) {
      const batch = sheetData.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (row) => {
          try {
            const email = col(row, 'email', 'email address', 'e-mail').toLowerCase();
            const mobile = col(row, 'mobile no.', 'mobile no', 'mobile', 'phone', 'phone no.', 'phone no', 'contact', 'contact no.', 'mobile number');
            const fullName = col(row, 'full name', 'name', 'fullname', 'student name', 'alumni name');

            // Skip completely empty rows
            if (!email && !mobile && !fullName) return;

            const passoutYear = Number(col(row, 'passout year', 'passing year', 'batch', 'year', 'graduation year')) || null;
            const branch = col(row, 'branch', 'department', 'dept', 'stream', 'course');
            const currentStatus = col(row, 'current status', 'status', 'employment status');

            const rawRole = sanitizeString(col(row, 'current job title/role', 'job title', 'role', 'designation', 'position', 'current role'));
            const rawCompany = sanitizeString(col(row, 'company / organization', 'company', 'organization', 'organisation', 'employer', 'company name'));
            const currentLocation = sanitizeString(col(row, 'current location', 'location', 'city', 'current city'));
            const hometown = sanitizeString(col(row, 'hometown', 'home town', 'native place', 'native'));
            const linkedin = sanitizeString(col(row, 'linkedin profile', 'linkedin', 'linkedin url', 'linkedin link'));
            const rawPhotoUrl = sanitizeString(col(row,
              'cloudinary direct link', 'photo thumbnail url', 'photo drive link',
              'photo url', 'photo link', 'image url', 'image link', 'photo', 'image',
              'profile photo', 'profile picture', 'profile pic'
            ));

            const directPhotoUrl = formatGoogleDriveUrl(rawPhotoUrl);

            const isWorking = currentStatus.toLowerCase().includes('work') || Boolean(rawRole && rawCompany);
            let isCurrentlyEmployed = false;
            let companyName = null;
            let jobTitle = null;
            let institutionName = null;
            let employmentType = null;
            let displayHeadline = '';

            if (isWorking) {
              isCurrentlyEmployed = true;
              jobTitle = rawRole;
              companyName = rawCompany;

              const combined = `${jobTitle || ''} ${companyName || ''}`.toLowerCase();
              const isGovt = GOVT_KEYWORDS.some((kw) => combined.includes(kw));
              employmentType = isGovt ? 'GOVERNMENT' : 'PRIVATE';

              displayHeadline = jobTitle && companyName 
                ? `${jobTitle} at ${companyName}` 
                : (jobTitle || companyName || 'Employed');
            } else if (currentStatus.toLowerCase().includes('studying') || currentStatus.toLowerCase().includes('higher')) {
              institutionName = rawCompany;
              displayHeadline = institutionName 
                ? `Student at ${institutionName}` 
                : 'Pursuing Higher Studies';
            } else if (currentStatus.toLowerCase().includes('preparing')) {
              displayHeadline = 'Preparing for Competitive Exams';
            } else {
              displayHeadline = currentStatus;
            }

            // Try uploading to Cloudinary; if it fails, fall back to the original URL
            let resolvedPhotoUrl = directPhotoUrl || null;
            let photoPublicId = null;

            if (directPhotoUrl) {
              try {
                const photoData = await uploadToCloudinary(directPhotoUrl, 'alumni_profiles', mobile || email);
                if (photoData) {
                  resolvedPhotoUrl = typeof photoData === 'string' ? photoData : (photoData.secure_url || directPhotoUrl);
                  photoPublicId = photoData.public_id || null;
                  console.log(`✅ Cloudinary upload OK for ${fullName}`);
                }
              } catch (cloudErr) {
                // Keep the original Google Drive URL as fallback — data is still saved
                console.warn(`⚠️ Cloudinary failed for ${fullName}, using original URL: ${cloudErr.message}`);
              }
            }

            const updateDoc = {
              name: fullName,
              fullName,
              email,
              phone: mobile,
              mobile,
              batch: passoutYear ? String(passoutYear) : '2022',
              passoutYear,
              department: branch || 'Other',
              branch,
              currentStatus,
              isCurrentlyEmployed,
              employmentType,
              role: jobTitle || '',
              jobTitle: jobTitle || '',
              company: companyName || '',
              companyName: companyName || '',
              institutionName: institutionName || '',
              location: currentLocation || '',
              currentLocation: currentLocation || '',
              hometown: hometown || '',
              linkedin: linkedin || '',
              linkedinProfile: linkedin || '',
              displayHeadline,
              status: ALUMNI_STATUS.APPROVED,
              ...(resolvedPhotoUrl && { photo: resolvedPhotoUrl, photoUrl: resolvedPhotoUrl }),
              ...(photoPublicId && { photoPublicId }),
            };

            const queryConditions = [];
            if (email) queryConditions.push({ email });
            if (mobile) queryConditions.push({ mobile });
            if (mobile) queryConditions.push({ phone: mobile });

            const result = await Alumni.updateOne(
              { $or: queryConditions },
              { $set: updateDoc },
              { upsert: true }
            );

            if (result.upsertedCount > 0) {
              insertedCount++;
            } else {
              updatedCount++;
            }
          } catch (rowErr) {
            errors.push({ name: row['Full Name'] || row['Email'] || 'Unknown', error: rowErr.message });
          }
        })
      );
    }

    return sendSuccess(res, {
      inserted: insertedCount,
      updated: updatedCount,
      errorsCount: errors.length,
      errors
    }, HTTP_STATUS.OK, 'Bulk processing completed');
  } catch (err) {
    console.error('Upload Error:', err);
    return sendError(res, err.message, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  login,
  verifyToken,
  getAdminStats,
  getPendingAlumni,
  getAllAlumni,
  approveAlumni,
  rejectAlumni,
  updateAlumni,
  deleteAlumni,
  bulkUploadAlumni
};
