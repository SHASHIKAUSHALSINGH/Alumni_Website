const Joi = require('joi');
const mongoose = require('mongoose');
const Alumni = require('../models/Alumni');
const AlumniContactRequest = require('../models/AlumniContactRequest');
const Institution = require('../models/Institution');
const Department = require('../models/Department');
const WebsiteSettings = require('../models/WebsiteSettings');
const { uploadToCloudinary } = require('../config/cloudinary');
const { alumniSubmitSchema } = require('../middleware/validate');
const { normalizePhone } = require('../utils/phone');
const { searchPublicAlumni, SearchValidationError } = require('../services/alumniSearch');
const {
  publicAlumniFilter,
  PUBLIC_INTERNAL_EXCLUSION,
  sanitizePublicAlumni
} = require('../services/visibility');
const { notifyEvent } = require('../services/notificationService');
const { escapeRegex, normalizeText, isIgnorableToken } = require('../utils/query');
const {
  extractEmployerRaw,
  extractCityRaw,
  normalizeEmployer,
  normalizeCity
} = require('../utils/normalization');
const { isDatabaseUnavailableError } = require('../utils/dbError');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS, ERROR_MESSAGES, ALUMNI_STATUS } = require('../constants');

const respondDirectoryUnavailable = (res) => {
  res.set('Cache-Control', 'no-store');
  return sendError(
    res,
    ERROR_MESSAGES.DIRECTORY_UNAVAILABLE,
    HTTP_STATUS.SERVICE_UNAVAILABLE
  );
};

const parseBooleanInput = (val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return false;
};

const parseStringList = (val) => {
  if (Array.isArray(val)) {
    return val.map((item) => String(item || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item || '').trim()).filter(Boolean);
        }
      } catch {
        // Fallback to comma split
      }
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

/**
 * Get approved alumni list with unified search, pagination, and dynamic filters
 */
const getAlumni = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return respondDirectoryUnavailable(res);
    }
    const result = await searchPublicAlumni(req.query);
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      filters: result.filters
    });
  } catch (error) {
    if (error instanceof SearchValidationError) {
      return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
    }
    if (mongoose.connection.readyState !== 1 || isDatabaseUnavailableError(error)) {
      return respondDirectoryUnavailable(res);
    }
    console.error('Error fetching alumni:', error);
    return sendError(res, ERROR_MESSAGES.FETCH_ALUMNI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Backward-compatible search endpoint delegating to unified search service
 */
const searchAlumni = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return respondDirectoryUnavailable(res);
    }
    const result = await searchPublicAlumni(req.query);
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      filters: result.filters
    });
  } catch (error) {
    if (error instanceof SearchValidationError) {
      return sendError(res, error.message, HTTP_STATUS.BAD_REQUEST);
    }
    if (mongoose.connection.readyState !== 1 || isDatabaseUnavailableError(error)) {
      return respondDirectoryUnavailable(res);
    }
    console.error('Error searching alumni:', error);
    return sendError(res, ERROR_MESSAGES.SEARCH_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const { normalizeAliasKey } = require('../seeds/institutions');

/**
 * GET /api/alumni/featured - Public featured alumni sorted by featuredOrder
 */
const getFeaturedAlumni = async (req, res) => {
  try {
    const docs = await Alumni.find({
      ...publicAlumniFilter(),
      isFeatured: true
    })
      .sort({ featuredOrder: 1, updatedAt: -1 })
      .limit(12)
      .select(PUBLIC_INTERNAL_EXCLUSION)
      .populate('institutionId', 'name shortName slug')
      .populate('departmentId', 'name shortName slug');

    return sendSuccess(res, docs.map((d) => sanitizePublicAlumni(d)));
  } catch (error) {
    console.error('Error fetching featured alumni:', error);
    return sendError(res, ERROR_MESSAGES.FETCH_ALUMNI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Get public alumni statistics (using canonical public visibility rules & normalized values)
 */
const getPublicStats = async (req, res) => {
  try {
    const baseFilter = publicAlumniFilter();

    const [
      publishedRecords,
      activeInstitutions,
      allDepartments,
      batchStats,
      departmentStats,
      mentorsCount
    ] = await Promise.all([
      Alumni.find(baseFilter)
        .select('department branch company companyName currentCompany location currentLocation currentCity privacySettings')
        .lean(),
      Institution.countDocuments({ isActive: true }),
      Department.find({}).select('name shortName slug departmentCode historicalAliases').lean(),
      Alumni.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$batch', count: { $sum: 1 } } },
        { $sort: { _id: -1 } }
      ]),
      Alumni.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Alumni.countDocuments({ ...baseFilter, availableForMentorship: true })
    ]);

    // Build alias -> canonical slug lookup so department variations aren't double-counted
    const aliasToCanonicalDept = new Map();
    for (const dept of allDepartments) {
      const canonical = dept.slug || normalizeAliasKey(dept.name);
      for (const token of [
        dept.name,
        dept.shortName,
        dept.slug,
        dept.departmentCode,
        ...(dept.historicalAliases || [])
      ]) {
        const key = normalizeAliasKey(token);
        if (key) aliasToCanonicalDept.set(key, canonical);
      }
    }

    const uniqueCities = new Set();
    const uniqueEmployers = new Set();
    const uniqueDepartments = new Set();

    for (const rec of publishedRecords) {
      const privacy = rec.privacySettings || {};

      // Department normalization
      const rawDept = normalizeText(rec.department || rec.branch || '');
      if (!isIgnorableToken(rawDept)) {
        const canonicalDept =
          aliasToCanonicalDept.get(normalizeAliasKey(rawDept)) || rawDept.toLowerCase();
        uniqueDepartments.add(canonicalDept);
      }

      // City normalization (shared helper, privacy-aware)
      if (privacy.showLocation !== false) {
        const normCity = normalizeCity(extractCityRaw(rec));
        if (normCity) {
          uniqueCities.add(normCity.key);
        }
      }

      // Employer normalization (shared helper, privacy-aware)
      if (privacy.showCurrentCompany !== false) {
        const normEmp = normalizeEmployer(extractEmployerRaw(rec));
        if (normEmp) {
          uniqueEmployers.add(normEmp.key);
        }
      }
    }

    const totalAlumni = publishedRecords.length;

    return sendSuccess(res, {
      totalAlumni,
      batchStats: batchStats.map((b) => ({ batch: b._id, count: b.count })),
      departmentStats: departmentStats.map((d) => ({ department: d._id, count: d.count })),
      summary: {
        publishedAlumni: totalAlumni,
        activeInstitutions,
        departments: uniqueDepartments.size,
        cities: uniqueCities.size,
        employers: uniqueEmployers.size,
        mentors: mentorsCount
      }
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return sendError(res, 'Failed to fetch statistics', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Get single approved & published alumni profile by publicId (preferred) or legacy _id
 */
const getAlumniById = async (req, res) => {
  try {
    const identifier = String(req.params.id || '').trim();
    if (!identifier) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    const baseVisibility = publicAlumniFilter();
    let alumni = await Alumni.findOne({
      ...baseVisibility,
      publicId: identifier.toLowerCase()
    })
      .select(PUBLIC_INTERNAL_EXCLUSION)
      .populate('institutionId', 'name shortName slug')
      .populate('departmentId', 'name shortName slug');

    if (!alumni && /^[0-9a-fA-F]{24}$/.test(identifier)) {
      alumni = await Alumni.findOne({
        ...baseVisibility,
        _id: identifier
      })
        .select(PUBLIC_INTERNAL_EXCLUSION)
        .populate('institutionId', 'name shortName slug')
        .populate('departmentId', 'name shortName slug');
    }

    if (!alumni) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    // Fetch up to 4 related publicly visible alumni (same department/institution/batch, excluding self)
    const relatedOr = [];
    if (alumni.departmentId) {
      const deptId = alumni.departmentId._id || alumni.departmentId;
      relatedOr.push({ departmentId: deptId });
    }
    if (alumni.department) {
      relatedOr.push({
        department: new RegExp(`^${escapeRegex(alumni.department)}$`, 'i')
      });
    }
    if (alumni.institutionId) {
      const instId = alumni.institutionId._id || alumni.institutionId;
      relatedOr.push({ institutionId: instId });
    }
    if (alumni.batch) {
      relatedOr.push({ batch: alumni.batch });
    }

    let relatedDocs = [];
    if (relatedOr.length > 0) {
      relatedDocs = await Alumni.find({
        ...baseVisibility,
        _id: { $ne: alumni._id },
        $or: relatedOr
      })
        .sort({ batch: -1, name: 1 })
        .limit(4)
        .select(PUBLIC_INTERNAL_EXCLUSION)
        .populate('institutionId', 'name shortName slug')
        .populate('departmentId', 'name shortName slug');
    }

    const sanitizedProfile = sanitizePublicAlumni(alumni);
    const sanitizedRelated = relatedDocs.map((doc) => sanitizePublicAlumni(doc));

    return sendSuccess(res, {
      ...sanitizedProfile,
      related: sanitizedRelated
    });
  } catch (error) {
    console.error('Error fetching alumni:', error);
    return sendError(res, ERROR_MESSAGES.FETCH_ALUMNI_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * Submit new alumni registration
 */
const submitAlumni = async (req, res) => {
  try {
    const formData = req.body || {};

    const { error, value } = alumniSubmitSchema.validate({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      countryCode: formData.countryCode,
      phone: formData.phone,
      institutionId: formData.institutionId,
      departmentId: formData.departmentId,
      batch: formData.batch,
      enrollmentNumber: formData.enrollmentNumber,
      currentStatus: formData.currentStatus,
      currentRole: formData.currentRole,
      currentCompany: formData.currentCompany,
      employmentSector: formData.employmentSector,
      location: formData.location,
      hometown: formData.hometown,
      linkedin: formData.linkedin,
      githubUrl: formData.githubUrl,
      portfolioUrl: formData.portfolioUrl,
      bio: formData.bio,
      skills: formData.skills,
      availableForMentorship: formData.availableForMentorship,
      availableForReferrals: formData.availableForReferrals,
      availableForGuestLecture: formData.availableForGuestLecture,
      allowContactRequests: formData.allowContactRequests,
      mentorshipTopics: formData.mentorshipTopics,
      submissionKey: formData.submissionKey
    }, { abortEarly: false });

    if (error) {
      const errors = error.details.map((err) => ({
        field: err.path.join('.'),
        message: err.message
      }));

      return sendError(res, ERROR_MESSAGES.VALIDATION_FAILED, HTTP_STATUS.BAD_REQUEST, errors);
    }

    // 1. Validate & normalize phone number (defaults to +91, preserves international, keeps empty optional)
    const phoneCheck = normalizePhone(value.phone, value.countryCode || '+91');
    if (!phoneCheck.valid) {
      return sendError(
        res,
        phoneCheck.error || ERROR_MESSAGES.VALIDATION_FAILED,
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'phone', message: phoneCheck.error || 'Invalid phone number' }]
      );
    }

    // 2. Validate institution and department relationship
    const institution = await Institution.findOne({
      _id: value.institutionId,
      isActive: true
    });
    if (!institution) {
      return sendError(
        res,
        'Selected institution is invalid or inactive',
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'institutionId', message: 'Selected institution is invalid or inactive' }]
      );
    }

    const departmentDoc = await Department.findOne({
      _id: value.departmentId,
      institutionId: institution._id,
      isAvailableForRegistration: true
    });
    if (!departmentDoc) {
      return sendError(
        res,
        'Selected department does not belong to the chosen institution',
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'departmentId', message: 'Selected department does not belong to the chosen institution' }]
      );
    }

    // 3. Validate graduation year against institution history and current calendar year
    const graduationYear = Number.parseInt(value.batch, 10);
    const currentYear = new Date().getFullYear();
    const minYear = institution.establishedYear || 1963;
    if (graduationYear < minYear || graduationYear > currentYear) {
      const msg = `Graduation year must be between ${minYear} and ${currentYear} for ${institution.shortName || institution.name}`;
      return sendError(res, msg, HTTP_STATUS.BAD_REQUEST, [
        { field: 'batch', message: msg }
      ]);
    }

    // 4. Retry-safe idempotency check by submissionKey
    const submissionKey = value.submissionKey ? value.submissionKey.trim() : '';
    if (submissionKey) {
      const existingByKey = await Alumni.findOne({ submissionKey });
      if (existingByKey) {
        return sendSuccess(
          res,
          {
            id: existingByKey._id,
            publicId: existingByKey.publicId,
            name: existingByKey.name,
            status: existingByKey.status
          },
          HTTP_STATUS.OK,
          'Your registration has been submitted successfully. It will be reviewed by an admin.'
        );
      }
    }

    // 5. Duplicate email check (also handles concurrent idempotent submissionKey race)
    const emailLower = value.email.toLowerCase();
    const existingAlumni = await Alumni.findOne({ email: emailLower }).select('+submissionKey');
    if (existingAlumni) {
      if (submissionKey && existingAlumni.submissionKey === submissionKey) {
        return sendSuccess(
          res,
          {
            id: existingAlumni._id,
            publicId: existingAlumni.publicId,
            name: existingAlumni.name,
            status: existingAlumni.status
          },
          HTTP_STATUS.OK,
          'Your registration has been submitted successfully. It will be reviewed by an admin.'
        );
      }
      return sendError(res, ERROR_MESSAGES.EMAIL_EXISTS, HTTP_STATUS.CONFLICT);
    }

    let photoUrl = '';
    let photoPublicId = '';
    if (req.file) {
      try {
        const photoData = await uploadToCloudinary(req.file.buffer, 'alumni');
        if (photoData) {
          photoUrl = typeof photoData === 'string' ? photoData : photoData.secure_url || '';
          photoPublicId = photoData.public_id || '';
        }
      } catch (uploadError) {
        console.error('❌ Photo upload to Cloudinary failed:', uploadError.message || uploadError);
      }
    }

    const alumniData = {
      firstName: value.firstName,
      lastName: value.lastName,
      name: `${value.firstName} ${value.lastName}`.trim(),
      email: emailLower,
      phone: phoneCheck.e164,
      institutionId: institution._id,
      departmentId: departmentDoc._id,
      enrollmentNumber: value.enrollmentNumber || '',
      batch: String(graduationYear),
      passoutYear: graduationYear,
      graduationYear,
      department: departmentDoc.name,
      branch: departmentDoc.name,
      currentStatus: value.currentStatus,
      employmentStatus: value.currentStatus,
      role: value.currentRole || '',
      currentDesignation: value.currentRole || '',
      company: value.currentCompany || '',
      currentCompany: value.currentCompany || '',
      employmentSector: value.employmentSector || null,
      employmentType: value.employmentSector || null,
      location: value.location || '',
      currentCity: value.location || '',
      hometown: value.hometown,
      linkedin: value.linkedin || '',
      linkedInUrl: value.linkedin || '',
      githubUrl: value.githubUrl || '',
      portfolioUrl: value.portfolioUrl || '',
      bio: value.bio || '',
      biography: value.bio || '',
      skills: parseStringList(value.skills),
      availableForMentorship: parseBooleanInput(value.availableForMentorship),
      availableForReferrals: parseBooleanInput(value.availableForReferrals),
      availableForGuestLecture: parseBooleanInput(value.availableForGuestLecture),
      mentorshipTopics: parseStringList(value.mentorshipTopics),
      privacySettings: {
        showEmail: false,
        showPhone: false,
        showCurrentCompany: true,
        showLocation: true,
        showSocialLinks: true,
        allowContactRequests: parseBooleanInput(value.allowContactRequests)
      },
      photo: photoUrl,
      photoPublicId,
      registrationSource: 'SELF_REGISTERED',
      status: ALUMNI_STATUS.PENDING,
      approvalStatus: 'PENDING',
      submittedAt: new Date()
    };

    if (submissionKey) {
      alumniData.submissionKey = submissionKey;
    }

    const alumni = new Alumni(alumniData);
    await alumni.save();

    const settingsDoc = await WebsiteSettings.findOne({ singletonKey: 'global' }).lean();
    const confirmationMessage =
      settingsDoc?.registrationConfirmationText ||
      'Your registration has been submitted successfully. Our administration team will review your details and activate your profile once verified.';

    await notifyEvent({
      recipientEmail: alumni.email,
      recipientAlumniId: alumni._id,
      institutionId: institution._id,
      eventType: 'REGISTRATION_RECEIVED',
      title: 'Alumni Registration Received',
      message: `Thank you ${alumni.name}. Your registration for ${institution.name} has been received for administrative review.`,
      destinationUrl: '/search',
      dedupeKey: `reg-received-${alumni._id}`
    });

    return sendSuccess(
      res,
      {
        id: alumni._id,
        publicId: alumni.publicId,
        name: alumni.name,
        status: alumni.status
      },
      HTTP_STATUS.CREATED,
      confirmationMessage
    );
  } catch (error) {
    // Handle concurrent duplicate race conditions cleanly
    if (error && error.code === 11000) {
      const submissionKey = req.body && req.body.submissionKey ? String(req.body.submissionKey).trim() : '';
      if (submissionKey) {
        const winner = await Alumni.findOne({ submissionKey });
        if (winner) {
          return sendSuccess(
            res,
            {
              id: winner._id,
              publicId: winner.publicId,
              name: winner.name,
              status: winner.status
            },
            HTTP_STATUS.OK,
            'Your registration has been submitted successfully. It will be reviewed by an admin.'
          );
        }
      }
      return sendError(res, ERROR_MESSAGES.EMAIL_EXISTS, HTTP_STATUS.CONFLICT);
    }

    console.error('Error submitting alumni:', error);
    return sendError(res, ERROR_MESSAGES.SUBMIT_FAILED, HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const contactRequestSchema = Joi.object({
  senderName: Joi.string().trim().min(2).max(120).required(),
  senderEmail: Joi.string().trim().email().required(),
  subject: Joi.string().trim().min(3).max(160).required(),
  message: Joi.string().trim().min(10).max(1500).required()
});

/**
 * POST /api/alumni/:id/contact-request - Send privacy-preserving contact request to an opted-in alumnus
 */
const submitContactRequest = async (req, res) => {
  try {
    const identifier = String(req.params.id || '').trim();
    const baseVisibility = publicAlumniFilter();

    let target = await Alumni.findOne({ ...baseVisibility, publicId: identifier.toLowerCase() });
    if (!target && /^[0-9a-fA-F]{24}$/.test(identifier)) {
      target = await Alumni.findOne({ ...baseVisibility, _id: identifier });
    }

    if (!target) {
      return sendError(res, ERROR_MESSAGES.ALUMNI_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    if (!target.privacySettings?.allowContactRequests) {
      return sendError(
        res,
        'This alumnus is not accepting public contact requests',
        HTTP_STATUS.FORBIDDEN
      );
    }

    const { error, value } = contactRequestSchema.validate(req.body || {}, {
      abortEarly: false,
      stripUnknown: true
    });
    if (error) {
      return sendError(
        res,
        ERROR_MESSAGES.VALIDATION_FAILED,
        HTTP_STATUS.BAD_REQUEST,
        error.details.map((d) => ({ field: d.path.join('.'), message: d.message }))
      );
    }

    const created = await AlumniContactRequest.create({
      targetAlumniId: target._id,
      senderName: value.senderName,
      senderEmail: value.senderEmail.toLowerCase(),
      subject: value.subject,
      message: value.message,
      status: 'PENDING'
    });

    await notifyEvent({
      recipientEmail: target.email,
      recipientAlumniId: target._id,
      institutionId: target.institutionId || null,
      eventType: 'REGISTRATION_RECEIVED',
      title: `New Alumni Contact Request: ${value.subject}`,
      message: `${value.senderName} (${value.senderEmail}) sent you a contact message: ${value.message}`,
      destinationUrl: `/alumni/${target.publicId || target._id}`
    });

    return sendSuccess(
      res,
      { id: created._id, status: created.status },
      HTTP_STATUS.CREATED,
      'Your contact request has been submitted without exposing private contact details.'
    );
  } catch (err) {
    console.error('Error submitting alumni contact request:', err);
    return sendError(res, 'Failed to submit contact request', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const resubmitCorrectionSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  correctionToken: Joi.string().trim().required(),
  firstName: Joi.string().trim().min(1).max(50).optional(),
  lastName: Joi.string().trim().min(1).max(50).optional(),
  phone: Joi.string().trim().allow('', null).max(30).optional(),
  countryCode: Joi.string().trim().pattern(/^\+?\d{1,4}$/).allow('', null).optional(),
  currentRole: Joi.string().trim().allow('', null).max(100).optional(),
  currentCompany: Joi.string().trim().allow('', null).max(200).optional(),
  location: Joi.string().trim().allow('', null).max(150).optional(),
  linkedin: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).max(300).optional(),
  bio: Joi.string().trim().allow('', null).max(1000).optional()
});

/**
 * POST /api/alumni/resubmit-correction - Transition CORRECTION_REQUIRED -> PENDING with updated fields
 */
const resubmitCorrection = async (req, res) => {
  try {
    const { error, value } = resubmitCorrectionSchema.validate(req.body || {}, {
      abortEarly: false,
      stripUnknown: true
    });
    if (error) {
      return sendError(
        res,
        ERROR_MESSAGES.VALIDATION_FAILED,
        HTTP_STATUS.BAD_REQUEST,
        error.details.map((d) => ({ field: d.path.join('.'), message: d.message }))
      );
    }

    const alumni = await Alumni.findOne({
      email: value.email.toLowerCase(),
      approvalStatus: 'CORRECTION_REQUIRED'
    }).select('+correctionToken +reviewHistory');

    if (!alumni || alumni.correctionToken !== value.correctionToken) {
      return sendError(res, 'Invalid email or correction token', HTTP_STATUS.BAD_REQUEST);
    }

    if (value.phone !== undefined) {
      const phoneCheck = normalizePhone(value.phone, value.countryCode || '+91');
      if (!phoneCheck.valid) {
        return sendError(res, phoneCheck.error || 'Invalid phone number', HTTP_STATUS.BAD_REQUEST);
      }
      alumni.phone = phoneCheck.e164;
      alumni.mobile = phoneCheck.e164;
    }

    if (value.firstName) alumni.firstName = value.firstName;
    if (value.lastName) alumni.lastName = value.lastName;
    if (value.firstName || value.lastName) {
      const full = `${alumni.firstName || ''} ${alumni.lastName || ''}`.trim();
      if (full) {
        alumni.name = full;
        alumni.fullName = full;
      }
    }
    if (value.currentRole !== undefined) {
      alumni.role = value.currentRole || '';
      alumni.jobTitle = value.currentRole || '';
      alumni.currentDesignation = value.currentRole || '';
    }
    if (value.currentCompany !== undefined) {
      alumni.company = value.currentCompany || '';
      alumni.companyName = value.currentCompany || '';
      alumni.currentCompany = value.currentCompany || '';
    }
    if (value.location !== undefined) {
      alumni.location = value.location || '';
      alumni.currentLocation = value.location || '';
      alumni.currentCity = value.location || '';
    }
    if (value.linkedin !== undefined) {
      alumni.linkedin = value.linkedin || '';
      alumni.linkedinProfile = value.linkedin || '';
      alumni.linkedInUrl = value.linkedin || '';
    }
    if (value.bio !== undefined) {
      alumni.bio = value.bio || '';
      alumni.biography = value.bio || '';
    }

    alumni.approvalStatus = 'PENDING';
    alumni.status = ALUMNI_STATUS.PENDING;
    alumni.correctionToken = undefined;
    alumni.reviewHistory.push({
      fromStatus: 'CORRECTION_REQUIRED',
      toStatus: 'PENDING',
      reason: 'Applicant resubmitted corrected application',
      reviewedByUsername: 'applicant',
      reviewedAt: new Date()
    });

    await alumni.save();

    return sendSuccess(
      res,
      { id: alumni._id, publicId: alumni.publicId, approvalStatus: alumni.approvalStatus },
      HTTP_STATUS.OK,
      'Your updated application has been resubmitted for review.'
    );
  } catch (err) {
    console.error('Error resubmitting correction:', err);
    return sendError(res, 'Failed to resubmit correction', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  getAlumni,
  searchAlumni,
  getFeaturedAlumni,
  getPublicStats,
  getAlumniById,
  submitAlumni,
  submitContactRequest,
  resubmitCorrection
};
