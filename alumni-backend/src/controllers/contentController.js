const crypto = require('crypto');
const Joi = require('joi');
const Alumni = require('../models/Alumni');
const { MENTORSHIP_TOPICS } = require('../models/Alumni');
const Institution = require('../models/Institution');
const SuccessStory = require('../models/SuccessStory');
const { STORY_CATEGORIES } = require('../models/SuccessStory');
const JobOpportunity = require('../models/JobOpportunity');
const { OPPORTUNITY_TYPES, WORK_MODES } = require('../models/JobOpportunity');
const Event = require('../models/Event');
const { EVENT_TYPES } = require('../models/Event');
const EventRegistration = require('../models/EventRegistration');
const Announcement = require('../models/Announcement');
const { ANNOUNCEMENT_PRIORITIES } = require('../models/Announcement');
const GalleryItem = require('../models/GalleryItem');
const MentorshipRequest = require('../models/MentorshipRequest');
const { MENTORSHIP_STATUSES } = require('../models/MentorshipRequest');
const WebsiteSettings = require('../models/WebsiteSettings');
const { DEFAULT_SOCIAL_LINKS } = require('../models/WebsiteSettings');
const { publicAlumniFilter, PUBLIC_INTERNAL_EXCLUSION, sanitizePublicAlumni } = require('../services/visibility');
const { resolveAdminInstitutionFilter, canAccessInstitution, ADMIN_ROLES } = require('../middleware/rbac');
const { logAuditEvent } = require('../services/auditLogger');
const { notifyEvent } = require('../services/notificationService');
const { createUniqueSlug } = require('../utils/slug');
const { normalizePhone } = require('../utils/phone');
const { escapeRegex, normalizeText, parsePagination } = require('../utils/query');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS, ERROR_MESSAGES } = require('../constants');

const resolveOptionalInstitutionId = async (token) => {
  const clean = normalizeText(token);
  if (!clean || clean === 'all') return null;
  const inst = /^[0-9a-fA-F]{24}$/.test(clean)
    ? await Institution.findOne({ _id: clean, isActive: true }).select('_id')
    : await Institution.findOne({ slug: clean.toLowerCase(), isActive: true }).select('_id');
  return inst ? inst._id : 'NOT_FOUND';
};

/* ============================================================================
 * PHASE 10 — ALUMNI ACHIEVEMENTS & SUCCESS STORIES
 * ========================================================================== */

const storySchema = Joi.object({
  title: Joi.string().trim().min(5).max(180).required(),
  description: Joi.string().trim().min(20).max(4000).required(),
  category: Joi.string().valid(...STORY_CATEGORIES).required(),
  alumniName: Joi.string().trim().min(2).max(120).required(),
  alumniBatch: Joi.string().trim().allow('').max(10).optional(),
  submitterEmail: Joi.string().trim().email().allow('').optional(),
  institutionId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow('', null).optional(),
  departmentId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow('', null).optional(),
  achievementDate: Joi.date().optional(),
  coverImage: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('').optional(),
  supportingDocumentUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('').optional(),
  isFeatured: Joi.boolean().optional(),
  publicationStatus: Joi.string().valid('DRAFT', 'PUBLISHED').optional()
});

const listPublicStories = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
    const filter = { approvalStatus: 'APPROVED', publicationStatus: 'PUBLISHED' };

    if (typeof req.query.category === 'string' && STORY_CATEGORIES.includes(req.query.category.toUpperCase())) {
      filter.category = req.query.category.toUpperCase();
    }

    if (req.query.institution) {
      const instId = await resolveOptionalInstitutionId(req.query.institution);
      if (instId === 'NOT_FOUND') {
        return sendSuccess(res, [], HTTP_STATUS.OK, null, { total: 0, page, pages: 0, limit });
      }
      if (instId) filter.institutionId = instId;
    }

    const q = normalizeText(req.query.q);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { alumniName: rx }];
    }

    const [stories, total] = await Promise.all([
      SuccessStory.find(filter)
        .sort({ isFeatured: -1, achievementDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('institutionId', 'name shortName slug')
        .populate('departmentId', 'name shortName slug'),
      SuccessStory.countDocuments(filter)
    ]);

    return sendSuccess(res, stories, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: total > 0 ? Math.ceil(total / limit) : 0,
      limit
    });
  } catch (err) {
    console.error('Error listing public stories:', err);
    return sendError(res, 'Failed to fetch success stories', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const getPublicStoryBySlug = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const story = await SuccessStory.findOne({
      slug,
      approvalStatus: 'APPROVED',
      publicationStatus: 'PUBLISHED'
    })
      .populate('institutionId', 'name shortName slug')
      .populate('departmentId', 'name shortName slug')
      .populate('alumniId', 'publicId name batch department photo');

    if (!story) {
      return sendError(res, 'Success story not found', HTTP_STATUS.NOT_FOUND);
    }
    return sendSuccess(res, story);
  } catch (err) {
    console.error('Error fetching story:', err);
    return sendError(res, 'Failed to fetch success story', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const submitPublicStory = async (req, res) => {
  try {
    const { error, value } = storySchema.validate(req.body || {}, {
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

    const slug = await createUniqueSlug(SuccessStory, value.title);
    const created = await SuccessStory.create({
      ...value,
      institutionId: value.institutionId || null,
      departmentId: value.departmentId || null,
      slug,
      approvalStatus: 'PENDING',
      publicationStatus: 'DRAFT',
      isFeatured: false
    });

    return sendSuccess(
      res,
      { id: created._id, slug: created.slug, approvalStatus: created.approvalStatus },
      HTTP_STATUS.CREATED,
      'Achievement submitted for administrative review.'
    );
  } catch (err) {
    console.error('Error submitting story:', err);
    return sendError(res, 'Failed to submit achievement', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listAdminStories = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for requested institution', HTTP_STATUS.FORBIDDEN);
    }

    const filter = { ...scope.filter };
    if (req.query.approvalStatus) filter.approvalStatus = String(req.query.approvalStatus).toUpperCase();

    const stories = await SuccessStory.find(filter)
      .select('+supportingDocumentUrl +submitterEmail')
      .sort({ createdAt: -1 })
      .populate('institutionId', 'name shortName slug');

    return sendSuccess(res, stories);
  } catch (err) {
    console.error('Error listing admin stories:', err);
    return sendError(res, 'Failed to fetch stories', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const createAdminStory = async (req, res) => {
  try {
    const { error, value } = storySchema.validate(req.body || {}, {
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

    if (value.institutionId && !canAccessInstitution(req.admin, value.institutionId)) {
      return sendError(res, 'Forbidden for target institution', HTTP_STATUS.FORBIDDEN);
    }

    const slug = await createUniqueSlug(SuccessStory, value.title);
    const created = await SuccessStory.create({
      ...value,
      institutionId: value.institutionId || null,
      departmentId: value.departmentId || null,
      slug,
      approvalStatus: 'APPROVED',
      publicationStatus: value.publicationStatus || 'PUBLISHED',
      reviewedBy: req.admin.id,
      reviewedAt: new Date()
    });

    await logAuditEvent({
      req,
      action: 'CONTENT_MODERATED',
      entityType: 'SuccessStory',
      entityId: created._id,
      institutionId: created.institutionId,
      summary: `${req.admin.username} created published story "${created.title}"`
    });

    return sendSuccess(res, created, HTTP_STATUS.CREATED, 'Success story created');
  } catch (err) {
    console.error('Error creating admin story:', err);
    return sendError(res, 'Failed to create success story', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const moderateStory = async (req, res) => {
  try {
    const story = await SuccessStory.findById(req.params.id);
    if (!story) return sendError(res, 'Success story not found', HTTP_STATUS.NOT_FOUND);
    if (!canAccessInstitution(req.admin, story.institutionId)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const { approvalStatus, publicationStatus, isFeatured, reviewNote } = req.body || {};
    if (approvalStatus) {
      const upper = String(approvalStatus).toUpperCase();
      if (!['PENDING', 'APPROVED', 'CORRECTION_REQUIRED', 'REJECTED'].includes(upper)) {
        return sendError(res, 'Invalid approvalStatus', HTTP_STATUS.BAD_REQUEST);
      }
      story.approvalStatus = upper;
      if (upper === 'APPROVED' && !publicationStatus) {
        story.publicationStatus = 'PUBLISHED';
      } else if (upper !== 'APPROVED') {
        story.publicationStatus = 'DRAFT';
      }
    }
    if (publicationStatus && ['DRAFT', 'PUBLISHED'].includes(String(publicationStatus).toUpperCase())) {
      story.publicationStatus = String(publicationStatus).toUpperCase();
    }
    if (isFeatured !== undefined) story.isFeatured = Boolean(isFeatured);
    if (reviewNote !== undefined) story.reviewNote = String(reviewNote).trim();
    story.reviewedBy = req.admin.id;
    story.reviewedAt = new Date();

    await story.save();

    await logAuditEvent({
      req,
      action: 'CONTENT_MODERATED',
      entityType: 'SuccessStory',
      entityId: story._id,
      institutionId: story.institutionId,
      summary: `${req.admin.username} moderated story "${story.title}" -> ${story.approvalStatus}/${story.publicationStatus}`
    });

    return sendSuccess(res, story, HTTP_STATUS.OK, 'Success story updated');
  } catch (err) {
    console.error('Error moderating story:', err);
    return sendError(res, 'Failed to update success story', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/* ============================================================================
 * PHASE 11 — JOBS & INTERNSHIPS
 * ========================================================================== */

const opportunitySchema = Joi.object({
  title: Joi.string().trim().min(3).max(160).required(),
  company: Joi.string().trim().min(2).max(160).required(),
  opportunityType: Joi.string().valid(...OPPORTUNITY_TYPES).required(),
  description: Joi.string().trim().min(15).max(5000).required(),
  eligibleDepartments: Joi.array().items(Joi.string().trim()).optional(),
  eligibleGraduationYears: Joi.array().items(Joi.string().trim()).optional(),
  requiredExperience: Joi.string().trim().allow('').max(120).optional(),
  location: Joi.string().trim().allow('').max(150).optional(),
  workMode: Joi.string().valid(...WORK_MODES).default('ONSITE'),
  salaryRange: Joi.string().trim().allow('').max(100).optional(),
  applicationDeadline: Joi.date().required(),
  applicationUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).required().messages({
    'string.uri': 'Application URL must be a valid http:// or https:// link'
  }),
  postedByName: Joi.string().trim().min(2).max(120).required(),
  postedByEmail: Joi.string().trim().email().allow('').optional(),
  institutionId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow('', null).optional()
});

const listPublicOpportunities = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
    const nowUtc = new Date();

    const filter = {
      approvalStatus: 'APPROVED',
      applicationDeadline: { $gte: nowUtc }
    };

    if (typeof req.query.opportunityType === 'string' && OPPORTUNITY_TYPES.includes(req.query.opportunityType.toUpperCase())) {
      filter.opportunityType = req.query.opportunityType.toUpperCase();
    }
    if (typeof req.query.workMode === 'string' && WORK_MODES.includes(req.query.workMode.toUpperCase())) {
      filter.workMode = req.query.workMode.toUpperCase();
    }
    if (typeof req.query.department === 'string' && req.query.department.trim()) {
      filter.eligibleDepartments = new RegExp(escapeRegex(req.query.department.trim()), 'i');
    }
    if (typeof req.query.batch === 'string' && req.query.batch.trim()) {
      filter.eligibleGraduationYears = req.query.batch.trim();
    }
    if (typeof req.query.location === 'string' && req.query.location.trim()) {
      filter.location = new RegExp(escapeRegex(req.query.location.trim()), 'i');
    }

    if (req.query.institution) {
      const instId = await resolveOptionalInstitutionId(req.query.institution);
      if (instId === 'NOT_FOUND') {
        return sendSuccess(res, [], HTTP_STATUS.OK, null, { total: 0, page, pages: 0, limit });
      }
      if (instId) {
        filter.$or = [{ institutionId: instId }, { institutionId: null }];
      }
    }

    const q = normalizeText(req.query.q);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [{ title: rx }, { company: rx }, { description: rx }, { location: rx }]
      });
    }

    const [items, total] = await Promise.all([
      JobOpportunity.find(filter)
        .sort({ applicationDeadline: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('institutionId', 'name shortName slug'),
      JobOpportunity.countDocuments(filter)
    ]);

    return sendSuccess(res, items, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: total > 0 ? Math.ceil(total / limit) : 0,
      limit
    });
  } catch (err) {
    console.error('Error listing opportunities:', err);
    return sendError(res, 'Failed to fetch opportunities', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const getPublicOpportunityBySlug = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const item = await JobOpportunity.findOne({
      slug,
      approvalStatus: 'APPROVED',
      applicationDeadline: { $gte: new Date() }
    }).populate('institutionId', 'name shortName slug');

    if (!item) {
      return sendError(res, 'Opportunity not found or expired', HTTP_STATUS.NOT_FOUND);
    }
    return sendSuccess(res, item);
  } catch (err) {
    console.error('Error fetching opportunity:', err);
    return sendError(res, 'Failed to fetch opportunity', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const submitPublicOpportunity = async (req, res) => {
  try {
    const { error, value } = opportunitySchema.validate(req.body || {}, {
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

    if (new Date(value.applicationDeadline) <= new Date()) {
      return sendError(res, 'Application deadline must be in the future', HTTP_STATUS.BAD_REQUEST);
    }

    const slug = await createUniqueSlug(JobOpportunity, `${value.title}-${value.company}`);
    const created = await JobOpportunity.create({
      ...value,
      institutionId: value.institutionId || null,
      slug,
      approvalStatus: 'PENDING'
    });

    return sendSuccess(
      res,
      { id: created._id, slug: created.slug, approvalStatus: created.approvalStatus },
      HTTP_STATUS.CREATED,
      'Opportunity submitted for administrative verification.'
    );
  } catch (err) {
    console.error('Error submitting opportunity:', err);
    return sendError(res, 'Failed to submit opportunity', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const reportOpportunity = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const reason = normalizeText(req.body?.reason);
    if (reason.length < 5) {
      return sendError(res, 'Please provide a reason for reporting (min 5 characters)', HTTP_STATUS.BAD_REQUEST);
    }

    const updated = await JobOpportunity.findOneAndUpdate(
      { slug, approvalStatus: 'APPROVED' },
      {
        $push: {
          reports: {
            reporterEmail: normalizeText(req.body?.reporterEmail).toLowerCase(),
            reason
          }
        },
        $inc: { reportCount: 1 }
      },
      { new: true }
    );

    if (!updated) {
      return sendError(res, 'Opportunity not found', HTTP_STATUS.NOT_FOUND);
    }
    return sendSuccess(res, { reported: true }, HTTP_STATUS.OK, 'Listing has been reported for moderation.');
  } catch (err) {
    console.error('Error reporting opportunity:', err);
    return sendError(res, 'Failed to report listing', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listAdminOpportunities = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for requested institution', HTTP_STATUS.FORBIDDEN);
    }
    const filter =
      req.admin.normalizedRole === ADMIN_ROLES.SUPER_ADMIN
        ? scope.filter
        : { $or: [scope.filter, { institutionId: null }] };

    const items = await JobOpportunity.find(filter)
      .select('+reports +postedByEmail')
      .sort({ createdAt: -1 })
      .populate('institutionId', 'name shortName slug');

    return sendSuccess(res, items);
  } catch (err) {
    console.error('Error listing admin opportunities:', err);
    return sendError(res, 'Failed to fetch opportunities', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const createAdminOpportunity = async (req, res) => {
  try {
    const { error, value } = opportunitySchema.validate(req.body || {}, {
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
    if (value.institutionId && !canAccessInstitution(req.admin, value.institutionId)) {
      return sendError(res, 'Forbidden for target institution', HTTP_STATUS.FORBIDDEN);
    }

    const slug = await createUniqueSlug(JobOpportunity, `${value.title}-${value.company}`);
    const created = await JobOpportunity.create({
      ...value,
      institutionId: value.institutionId || null,
      slug,
      approvalStatus: 'APPROVED',
      reviewedBy: req.admin.id,
      reviewedAt: new Date()
    });

    await logAuditEvent({
      req,
      action: 'CONTENT_MODERATED',
      entityType: 'JobOpportunity',
      entityId: created._id,
      institutionId: created.institutionId,
      summary: `${req.admin.username} published opportunity "${created.title}" at ${created.company}`
    });

    return sendSuccess(res, created, HTTP_STATUS.CREATED, 'Opportunity created');
  } catch (err) {
    console.error('Error creating admin opportunity:', err);
    return sendError(res, 'Failed to create opportunity', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const moderateOpportunity = async (req, res) => {
  try {
    const item = await JobOpportunity.findById(req.params.id);
    if (!item) return sendError(res, 'Opportunity not found', HTTP_STATUS.NOT_FOUND);
    if (item.institutionId && !canAccessInstitution(req.admin, item.institutionId)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const { approvalStatus, reviewNote } = req.body || {};
    if (approvalStatus && ['PENDING', 'APPROVED', 'REJECTED', 'CLOSED'].includes(String(approvalStatus).toUpperCase())) {
      item.approvalStatus = String(approvalStatus).toUpperCase();
    }
    if (reviewNote !== undefined) item.reviewNote = String(reviewNote).trim();
    item.reviewedBy = req.admin.id;
    item.reviewedAt = new Date();
    await item.save();

    await logAuditEvent({
      req,
      action: 'CONTENT_MODERATED',
      entityType: 'JobOpportunity',
      entityId: item._id,
      institutionId: item.institutionId,
      summary: `${req.admin.username} updated opportunity "${item.title}" -> ${item.approvalStatus}`
    });

    return sendSuccess(res, item, HTTP_STATUS.OK, 'Opportunity updated');
  } catch (err) {
    console.error('Error moderating opportunity:', err);
    return sendError(res, 'Failed to update opportunity', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/* ============================================================================
 * PHASE 12 — EVENTS, CAPACITY-SAFE REGISTRATION, ANNOUNCEMENTS & GALLERY
 * ========================================================================== */

const eventSchema = Joi.object({
  title: Joi.string().trim().min(3).max(180).required(),
  description: Joi.string().trim().min(10).max(5000).required(),
  institutionId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow('', null).optional(),
  eventType: Joi.string().valid(...EVENT_TYPES).required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().allow(null).optional(),
  venue: Joi.string().trim().allow('').max(250).optional(),
  onlineMeetingInfo: Joi.string().trim().allow('').max(400).optional(),
  registrationDeadline: Joi.date().allow(null).optional(),
  capacity: Joi.number().integer().min(1).allow(null).optional(),
  coverImage: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('').optional(),
  pastEventGallery: Joi.array().items(Joi.object({ url: Joi.string().required(), caption: Joi.string().allow('') })).optional(),
  registrationStatus: Joi.string().valid('OPEN', 'CLOSED', 'CANCELLED').optional(),
  publicationStatus: Joi.string().valid('DRAFT', 'PUBLISHED').optional()
});

const listPublicEvents = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
    const now = new Date();
    const scope = String(req.query.scope || 'all').toLowerCase();

    const filter = { publicationStatus: 'PUBLISHED' };
    if (scope === 'upcoming') {
      filter.startDate = { $gte: now };
      filter.registrationStatus = { $ne: 'CANCELLED' };
    } else if (scope === 'past') {
      filter.startDate = { $lt: now };
    }

    if (typeof req.query.eventType === 'string' && EVENT_TYPES.includes(req.query.eventType.toUpperCase())) {
      filter.eventType = req.query.eventType.toUpperCase();
    }

    if (req.query.institution) {
      const instId = await resolveOptionalInstitutionId(req.query.institution);
      if (instId === 'NOT_FOUND') {
        return sendSuccess(res, [], HTTP_STATUS.OK, null, { total: 0, page, pages: 0, limit });
      }
      if (instId) {
        filter.$or = [{ institutionId: instId }, { institutionId: null }];
      }
    }

    const sortDir = scope === 'past' ? -1 : 1;
    const [events, total] = await Promise.all([
      Event.find(filter)
        .sort({ startDate: sortDir })
        .skip(skip)
        .limit(limit)
        .populate('institutionId', 'name shortName slug'),
      Event.countDocuments(filter)
    ]);

    return sendSuccess(res, events, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: total > 0 ? Math.ceil(total / limit) : 0,
      limit
    });
  } catch (err) {
    console.error('Error listing public events:', err);
    return sendError(res, 'Failed to fetch events', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const getPublicEventBySlug = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const event = await Event.findOne({ slug, publicationStatus: 'PUBLISHED' })
      .populate('institutionId', 'name shortName slug');

    if (!event) return sendError(res, 'Event not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, event);
  } catch (err) {
    console.error('Error fetching event:', err);
    return sendError(res, 'Failed to fetch event', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const eventRegisterSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  email: Joi.string().trim().email().required(),
  phone: Joi.string().trim().allow('').max(30).optional(),
  batch: Joi.string().trim().allow('').max(10).optional(),
  department: Joi.string().trim().allow('').max(120).optional()
});

/**
 * POST /api/events/:slug/register - Atomic capacity-safe and duplicate-safe event registration
 */
const registerForEvent = async (req, res) => {
  try {
    const { error, value } = eventRegisterSchema.validate(req.body || {}, {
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

    const phoneCheck = normalizePhone(value.phone, '+91');
    if (!phoneCheck.valid) {
      return sendError(res, phoneCheck.error || 'Invalid phone number', HTTP_STATUS.BAD_REQUEST);
    }

    const slug = String(req.params.slug || '').trim().toLowerCase();
    const existingEvent = await Event.findOne({ slug, publicationStatus: 'PUBLISHED' });
    if (!existingEvent) {
      return sendError(res, 'Event not found', HTTP_STATUS.NOT_FOUND);
    }

    if (existingEvent.registrationStatus !== 'OPEN') {
      return sendError(
        res,
        existingEvent.registrationStatus === 'CANCELLED'
          ? 'This event has been cancelled'
          : 'Registrations for this event are closed',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    if (existingEvent.registrationDeadline && new Date() > new Date(existingEvent.registrationDeadline)) {
      return sendError(res, 'The registration deadline for this event has passed', HTTP_STATUS.BAD_REQUEST);
    }

    const emailLower = value.email.toLowerCase();
    const alreadyRegistered = await EventRegistration.findOne({
      eventId: existingEvent._id,
      email: emailLower,
      status: { $in: ['REGISTERED', 'ATTENDED'] }
    });
    if (alreadyRegistered) {
      return sendError(res, 'You are already registered for this event', HTTP_STATUS.CONFLICT);
    }

    // Atomically claim a seat ONLY if capacity is null or registeredCount < capacity
    const reservedEvent = await Event.findOneAndUpdate(
      {
        _id: existingEvent._id,
        registrationStatus: 'OPEN',
        $or: [
          { capacity: null },
          { capacity: { $exists: false } },
          { $expr: { $lt: ['$registeredCount', '$capacity'] } }
        ]
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!reservedEvent) {
      return sendError(res, 'Event has reached full capacity', HTTP_STATUS.CONFLICT);
    }

    const cancellationToken = crypto.randomBytes(16).toString('hex');

    try {
      const registration = await EventRegistration.create({
        eventId: reservedEvent._id,
        name: value.name,
        email: emailLower,
        phone: phoneCheck.e164,
        batch: value.batch || '',
        department: value.department || '',
        status: 'REGISTERED',
        cancellationToken
      });

      await notifyEvent({
        recipientEmail: emailLower,
        institutionId: reservedEvent.institutionId || null,
        eventType: 'EVENT_REGISTRATION_CONFIRMED',
        title: `Registration Confirmed: ${reservedEvent.title}`,
        message: `You are registered for ${reservedEvent.title} on ${new Date(reservedEvent.startDate).toDateString()}.`,
        destinationUrl: `/events/${reservedEvent.slug}`,
        dedupeKey: `event-reg-${registration._id}`
      });

      return sendSuccess(
        res,
        {
          registrationId: registration._id,
          cancellationToken,
          registeredCount: reservedEvent.registeredCount,
          capacity: reservedEvent.capacity
        },
        HTTP_STATUS.CREATED,
        'Event registration confirmed!'
      );
    } catch (insertErr) {
      // Roll back the reserved seat if duplicate registration race occurred
      await Event.updateOne(
        { _id: reservedEvent._id, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } }
      );
      if (insertErr && insertErr.code === 11000) {
        return sendError(res, 'You are already registered for this event', HTTP_STATUS.CONFLICT);
      }
      throw insertErr;
    }
  } catch (err) {
    console.error('Error registering for event:', err);
    return sendError(res, 'Failed to register for event', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const cancelEventRegistration = async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const email = normalizeText(req.body?.email).toLowerCase();
    const cancellationToken = normalizeText(req.body?.cancellationToken);

    if (!email || !cancellationToken) {
      return sendError(res, 'Email and cancellation token are required', HTTP_STATUS.BAD_REQUEST);
    }

    const event = await Event.findOne({ slug });
    if (!event) return sendError(res, 'Event not found', HTTP_STATUS.NOT_FOUND);

    const reg = await EventRegistration.findOne({
      eventId: event._id,
      email,
      status: 'REGISTERED'
    }).select('+cancellationToken');

    if (!reg || reg.cancellationToken !== cancellationToken) {
      return sendError(res, 'Active registration or token not found', HTTP_STATUS.NOT_FOUND);
    }

    reg.status = 'CANCELLED';
    await reg.save();

    await Event.updateOne(
      { _id: event._id, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );

    return sendSuccess(res, { cancelled: true }, HTTP_STATUS.OK, 'Event registration cancelled');
  } catch (err) {
    console.error('Error cancelling registration:', err);
    return sendError(res, 'Failed to cancel registration', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listAdminEvents = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for requested institution', HTTP_STATUS.FORBIDDEN);
    }
    const filter =
      req.admin.normalizedRole === ADMIN_ROLES.SUPER_ADMIN
        ? scope.filter
        : { $or: [scope.filter, { institutionId: null }] };

    const events = await Event.find(filter)
      .sort({ startDate: -1 })
      .populate('institutionId', 'name shortName slug');
    return sendSuccess(res, events);
  } catch (err) {
    console.error('Error listing admin events:', err);
    return sendError(res, 'Failed to fetch events', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const createAdminEvent = async (req, res) => {
  try {
    const { error, value } = eventSchema.validate(req.body || {}, {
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
    if (value.institutionId && !canAccessInstitution(req.admin, value.institutionId)) {
      return sendError(res, 'Forbidden for target institution', HTTP_STATUS.FORBIDDEN);
    }

    const slug = await createUniqueSlug(Event, value.title);
    const created = await Event.create({
      ...value,
      institutionId: value.institutionId || null,
      slug,
      createdBy: req.admin.id
    });

    await logAuditEvent({
      req,
      action: 'CONTENT_MODERATED',
      entityType: 'Event',
      entityId: created._id,
      institutionId: created.institutionId,
      summary: `${req.admin.username} created event "${created.title}"`
    });

    return sendSuccess(res, created, HTTP_STATUS.CREATED, 'Event created successfully');
  } catch (err) {
    console.error('Error creating event:', err);
    return sendError(res, 'Failed to create event', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const updateAdminEvent = async (req, res) => {
  try {
    const existing = await Event.findById(req.params.id);
    if (!existing) return sendError(res, 'Event not found', HTTP_STATUS.NOT_FOUND);
    if (existing.institutionId && !canAccessInstitution(req.admin, existing.institutionId)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const updateSchema = eventSchema.fork(['title', 'description', 'eventType', 'startDate'], (f) => f.optional());
    const { error, value } = updateSchema.validate(req.body || {}, {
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

    const updated = await Event.findByIdAndUpdate(existing._id, { $set: value }, { new: true });

    await logAuditEvent({
      req,
      action: 'CONTENT_MODERATED',
      entityType: 'Event',
      entityId: updated._id,
      institutionId: updated.institutionId,
      summary: `${req.admin.username} updated event "${updated.title}"`
    });

    return sendSuccess(res, updated, HTTP_STATUS.OK, 'Event updated');
  } catch (err) {
    console.error('Error updating event:', err);
    return sendError(res, 'Failed to update event', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const cancelAdminEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return sendError(res, 'Event not found', HTTP_STATUS.NOT_FOUND);
    if (event.institutionId && !canAccessInstitution(req.admin, event.institutionId)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    event.registrationStatus = 'CANCELLED';
    await event.save();

    const participants = await EventRegistration.find({
      eventId: event._id,
      status: 'REGISTERED'
    }).select('email');

    for (const p of participants) {
      await notifyEvent({
        recipientEmail: p.email,
        institutionId: event.institutionId || null,
        eventType: 'EVENT_CANCELLED',
        title: `Event Cancelled: ${event.title}`,
        message: `We regret to inform you that "${event.title}" has been cancelled by the organizers.`,
        destinationUrl: '/events',
        dedupeKey: `event-cancel-${event._id}-${p.email}`
      });
    }

    await logAuditEvent({
      req,
      action: 'CONTENT_MODERATED',
      entityType: 'Event',
      entityId: event._id,
      institutionId: event.institutionId,
      summary: `${req.admin.username} cancelled event "${event.title}" (notified ${participants.length} participants)`
    });

    return sendSuccess(res, event, HTTP_STATUS.OK, 'Event cancelled and participants notified');
  } catch (err) {
    console.error('Error cancelling event:', err);
    return sendError(res, 'Failed to cancel event', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const getEventParticipants = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return sendError(res, 'Event not found', HTTP_STATUS.NOT_FOUND);
    if (event.institutionId && !canAccessInstitution(req.admin, event.institutionId)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const participants = await EventRegistration.find({ eventId: event._id }).sort({ createdAt: -1 });
    return sendSuccess(res, { event, participants });
  } catch (err) {
    console.error('Error fetching event participants:', err);
    return sendError(res, 'Failed to fetch participants', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const markEventAttendance = async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['REGISTERED', 'ATTENDED', 'CANCELLED'].includes(status)) {
      return sendError(res, 'Invalid participant status', HTTP_STATUS.BAD_REQUEST);
    }

    const event = await Event.findById(req.params.id);
    if (!event) return sendError(res, 'Event not found', HTTP_STATUS.NOT_FOUND);
    if (event.institutionId && !canAccessInstitution(req.admin, event.institutionId)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const reg = await EventRegistration.findOne({ _id: req.params.regId, eventId: event._id });
    if (!reg) return sendError(res, 'Participant registration not found', HTTP_STATUS.NOT_FOUND);

    const wasActive = reg.status === 'REGISTERED' || reg.status === 'ATTENDED';
    const isNowActive = status === 'REGISTERED' || status === 'ATTENDED';

    reg.status = status;
    reg.attendedAt = status === 'ATTENDED' ? new Date() : null;
    await reg.save();

    if (wasActive && !isNowActive) {
      await Event.updateOne({ _id: event._id, registeredCount: { $gt: 0 } }, { $inc: { registeredCount: -1 } });
    } else if (!wasActive && isNowActive) {
      await Event.updateOne({ _id: event._id }, { $inc: { registeredCount: 1 } });
    }

    return sendSuccess(res, reg, HTTP_STATUS.OK, 'Participant status updated');
  } catch (err) {
    console.error('Error updating attendance:', err);
    return sendError(res, 'Failed to update attendance', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

// Announcements & Gallery
const listPublicAnnouncements = async (req, res) => {
  try {
    const now = new Date();
    const filter = {
      publicationStatus: 'PUBLISHED',
      publishDate: { $lte: now },
      $or: [{ expiryDate: null }, { expiryDate: { $gte: now } }]
    };

    if (req.query.institution) {
      const instId = await resolveOptionalInstitutionId(req.query.institution);
      if (instId && instId !== 'NOT_FOUND') {
        filter.$and = [{ $or: [{ institutionId: instId }, { institutionId: null }] }];
      }
    }

    const limit = Math.min(Number.parseInt(String(req.query.limit || '10'), 10) || 10, 50);
    const items = await Announcement.find(filter)
      .sort({ priority: -1, publishDate: -1 })
      .limit(limit)
      .populate('institutionId', 'name shortName slug');

    return sendSuccess(res, items);
  } catch (err) {
    console.error('Error listing announcements:', err);
    return sendError(res, 'Failed to fetch announcements', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listAdminAnnouncements = async (req, res) => {
  try {
    const items = await Announcement.find({})
      .sort({ createdAt: -1 })
      .populate('institutionId', 'name shortName slug');
    return sendSuccess(res, items);
  } catch (err) {
    console.error('Error listing admin announcements:', err);
    return sendError(res, 'Failed to fetch announcements', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const announcementSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  description: Joi.string().trim().min(5).max(3000).required(),
  institutionId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow('', null).optional(),
  publishDate: Joi.date().optional(),
  expiryDate: Joi.date().allow(null).optional(),
  priority: Joi.string().valid(...ANNOUNCEMENT_PRIORITIES).default('NORMAL'),
  publicationStatus: Joi.string().valid('DRAFT', 'PUBLISHED').default('PUBLISHED')
});

const createAdminAnnouncement = async (req, res) => {
  try {
    const { error, value } = announcementSchema.validate(req.body || {}, {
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
    const created = await Announcement.create({
      ...value,
      institutionId: value.institutionId || null,
      createdBy: req.admin.id
    });
    return sendSuccess(res, created, HTTP_STATUS.CREATED, 'Announcement created');
  } catch (err) {
    console.error('Error creating announcement:', err);
    return sendError(res, 'Failed to create announcement', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const updateAdminAnnouncement = async (req, res) => {
  try {
    const updateSchema = announcementSchema.fork(['title', 'description'], (f) => f.optional());
    const { error, value } = updateSchema.validate(req.body || {}, {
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
    const updated = await Announcement.findByIdAndUpdate(req.params.id, { $set: value }, { new: true });
    if (!updated) return sendError(res, 'Announcement not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, updated, HTTP_STATUS.OK, 'Announcement updated');
  } catch (err) {
    console.error('Error updating announcement:', err);
    return sendError(res, 'Failed to update announcement', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listPublicGallery = async (req, res) => {
  try {
    const filter = { publicationStatus: 'PUBLISHED' };
    if (req.query.category && req.query.category !== 'all') {
      filter.category = String(req.query.category).toLowerCase();
    }
    if (req.query.institution) {
      const instId = await resolveOptionalInstitutionId(req.query.institution);
      if (instId && instId !== 'NOT_FOUND') {
        filter.$or = [{ institutionId: instId }, { institutionId: null }];
      }
    }
    const limit = Math.min(Number.parseInt(String(req.query.limit || '24'), 10) || 24, 60);
    const items = await GalleryItem.find(filter)
      .sort({ displayOrder: 1, createdAt: -1 })
      .limit(limit)
      .populate('institutionId', 'name shortName slug');
    return sendSuccess(res, items);
  } catch (err) {
    console.error('Error listing gallery:', err);
    return sendError(res, 'Failed to fetch gallery', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listAdminGallery = async (req, res) => {
  try {
    const items = await GalleryItem.find({})
      .sort({ displayOrder: 1, createdAt: -1 })
      .populate('institutionId', 'name shortName slug');
    return sendSuccess(res, items);
  } catch (err) {
    console.error('Error listing admin gallery:', err);
    return sendError(res, 'Failed to fetch gallery', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const createAdminGalleryItem = async (req, res) => {
  try {
    const schema = Joi.object({
      title: Joi.string().trim().min(2).max(160).required(),
      caption: Joi.string().trim().allow('').max(300).optional(),
      category: Joi.string().valid('campus', 'academic', 'events', 'student', 'alumni').default('campus'),
      imageUrl: Joi.string().trim().required(),
      institutionId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).allow('', null).optional(),
      displayOrder: Joi.number().integer().min(0).default(100),
      publicationStatus: Joi.string().valid('DRAFT', 'PUBLISHED').default('PUBLISHED')
    });
    const { error, value } = schema.validate(req.body || {}, {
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
    const created = await GalleryItem.create({
      ...value,
      institutionId: value.institutionId || null,
      createdBy: req.admin.id
    });
    return sendSuccess(res, created, HTTP_STATUS.CREATED, 'Gallery item added');
  } catch (err) {
    console.error('Error adding gallery item:', err);
    return sendError(res, 'Failed to add gallery item', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const deleteAdminGalleryItem = async (req, res) => {
  try {
    const deleted = await GalleryItem.findByIdAndDelete(req.params.id);
    if (!deleted) return sendError(res, 'Gallery item not found', HTTP_STATUS.NOT_FOUND);
    return sendSuccess(res, null, HTTP_STATUS.OK, 'Gallery item deleted');
  } catch (err) {
    console.error('Error deleting gallery item:', err);
    return sendError(res, 'Failed to delete gallery item', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/* ============================================================================
 * PHASE 13 — MENTORSHIP & REFERRALS
 * ========================================================================== */

const listPublicMentors = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
    const andConditions = [
      publicAlumniFilter(),
      { availableForMentorship: true },
      { 'mentorshipPreferences.isPaused': { $ne: true } }
    ];

    if (typeof req.query.topic === 'string' && MENTORSHIP_TOPICS.includes(req.query.topic.toUpperCase())) {
      andConditions.push({ mentorshipTopics: req.query.topic.toUpperCase() });
    }
    if (req.query.institution) {
      const instId = await resolveOptionalInstitutionId(req.query.institution);
      if (instId === 'NOT_FOUND') {
        return sendSuccess(res, [], HTTP_STATUS.OK, null, { total: 0, page, pages: 0, limit });
      }
      if (instId) andConditions.push({ institutionId: instId });
    }
    if (typeof req.query.department === 'string' && req.query.department.trim()) {
      andConditions.push({ department: new RegExp(escapeRegex(req.query.department.trim()), 'i') });
    }
    const q = normalizeText(req.query.q);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      andConditions.push({ $or: [{ name: rx }, { company: rx }, { role: rx }, { department: rx }] });
    }

    const filter = { $and: andConditions };
    const [mentors, total] = await Promise.all([
      Alumni.find(filter)
        .sort({ isFeatured: -1, batch: -1, name: 1 })
        .skip(skip)
        .limit(limit)
        .select(PUBLIC_INTERNAL_EXCLUSION)
        .populate('institutionId', 'name shortName slug')
        .populate('departmentId', 'name shortName slug'),
      Alumni.countDocuments(filter)
    ]);

    const mentorIds = mentors.map((m) => m._id);
    const activeCounts = mentorIds.length > 0
      ? await MentorshipRequest.aggregate([
          { $match: { mentorAlumniId: { $in: mentorIds }, status: { $in: ['PENDING', 'ACCEPTED'] } } },
          { $group: { _id: '$mentorAlumniId', count: { $sum: 1 } } }
        ])
      : [];

    const countMap = new Map(activeCounts.map((c) => [String(c._id), c.count]));

    const enriched = mentors.map((m) => {
      const clean = sanitizePublicAlumni(m);
      const activeCount = countMap.get(String(m._id)) || 0;
      const maxCap = m.mentorshipPreferences?.maxActiveRequests || 3;
      return {
        ...clean,
        activeRequestCount: activeCount,
        maxActiveRequests: maxCap,
        hasAvailableCapacity: activeCount < maxCap
      };
    });

    return sendSuccess(res, enriched, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: total > 0 ? Math.ceil(total / limit) : 0,
      limit
    });
  } catch (err) {
    console.error('Error listing mentors:', err);
    return sendError(res, 'Failed to fetch mentors', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const mentorshipRequestSchema = Joi.object({
  mentorAlumniId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required(),
  requesterName: Joi.string().trim().min(2).max(120).required(),
  requesterEmail: Joi.string().trim().email().required(),
  requesterPhone: Joi.string().trim().allow('').max(30).optional(),
  requesterType: Joi.string().valid('STUDENT', 'ALUMNI').default('STUDENT'),
  requesterBatch: Joi.string().trim().allow('').max(10).optional(),
  requesterDepartment: Joi.string().trim().allow('').max(120).optional(),
  topic: Joi.string().valid(...MENTORSHIP_TOPICS).required(),
  message: Joi.string().trim().min(10).max(1500).required()
});

/**
 * POST /api/mentorship/requests - Prevents self-requests, duplicate active requests, paused mentors & over-capacity
 */
const submitMentorshipRequest = async (req, res) => {
  try {
    const { error, value } = mentorshipRequestSchema.validate(req.body || {}, {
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

    const mentor = await Alumni.findOne({
      _id: value.mentorAlumniId,
      ...publicAlumniFilter()
    });
    if (!mentor) {
      return sendError(res, 'Selected mentor profile is unavailable', HTTP_STATUS.NOT_FOUND);
    }

    if (!mentor.availableForMentorship) {
      return sendError(res, 'This alumnus has not opted into mentorship', HTTP_STATUS.BAD_REQUEST);
    }

    if (mentor.mentorshipPreferences?.isPaused) {
      return sendError(res, 'This mentor has temporarily paused mentorship availability', HTTP_STATUS.BAD_REQUEST);
    }

    const requesterEmailLower = value.requesterEmail.toLowerCase();
    const mentorEmailLower = (mentor.normalizedEmail || mentor.email || '').toLowerCase();
    if (mentorEmailLower && requesterEmailLower === mentorEmailLower) {
      return sendError(res, 'You cannot submit a mentorship request to yourself', HTTP_STATUS.BAD_REQUEST);
    }

    const existingActive = await MentorshipRequest.findOne({
      mentorAlumniId: mentor._id,
      requesterEmail: requesterEmailLower,
      status: { $in: ['PENDING', 'ACCEPTED'] }
    });
    if (existingActive) {
      return sendError(
        res,
        'You already have an active mentorship request with this mentor',
        HTTP_STATUS.CONFLICT
      );
    }

    const maxCap = mentor.mentorshipPreferences?.maxActiveRequests || 3;
    const activeCount = await MentorshipRequest.countDocuments({
      mentorAlumniId: mentor._id,
      status: { $in: ['PENDING', 'ACCEPTED'] }
    });
    if (activeCount >= maxCap) {
      return sendError(
        res,
        'This mentor has reached their maximum active mentorship request capacity',
        HTTP_STATUS.CONFLICT
      );
    }

    const created = await MentorshipRequest.create({
      mentorAlumniId: mentor._id,
      institutionId: mentor.institutionId || null,
      requesterName: value.requesterName,
      requesterEmail: requesterEmailLower,
      requesterPhone: value.requesterPhone || '',
      requesterType: value.requesterType,
      requesterBatch: value.requesterBatch || '',
      requesterDepartment: value.requesterDepartment || '',
      topic: value.topic,
      message: value.message,
      status: 'PENDING'
    });

    await notifyEvent({
      recipientEmail: mentor.email,
      recipientAlumniId: mentor._id,
      institutionId: mentor.institutionId || null,
      eventType: 'NEW_MENTORSHIP_REQUEST',
      title: `New Mentorship Request: ${value.topic.replace(/_/g, ' ')}`,
      message: `${value.requesterName} requested mentorship on ${value.topic.replace(/_/g, ' ')}.`,
      destinationUrl: '/mentorship',
      dedupeKey: `mentorship-req-${created._id}`
    });

    return sendSuccess(
      res,
      { id: created._id, status: created.status },
      HTTP_STATUS.CREATED,
      'Mentorship request submitted successfully.'
    );
  } catch (err) {
    if (err && err.code === 11000) {
      return sendError(
        res,
        'You already have an active mentorship request with this mentor',
        HTTP_STATUS.CONFLICT
      );
    }
    console.error('Error submitting mentorship request:', err);
    return sendError(res, 'Failed to submit mentorship request', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const listAdminMentorshipRequests = async (req, res) => {
  try {
    const scope = resolveAdminInstitutionFilter(req.admin, req.query.institutionId);
    if (!scope.allowed) {
      return sendError(res, 'Forbidden for requested institution', HTTP_STATUS.FORBIDDEN);
    }
    const filter = { ...scope.filter };
    if (req.query.status && MENTORSHIP_STATUSES.includes(String(req.query.status).toUpperCase())) {
      filter.status = String(req.query.status).toUpperCase();
    }

    const items = await MentorshipRequest.find(filter)
      .sort({ createdAt: -1 })
      .populate('mentorAlumniId', 'publicId name batch department company')
      .populate('institutionId', 'name shortName slug');

    return sendSuccess(res, items);
  } catch (err) {
    console.error('Error listing mentorship requests:', err);
    return sendError(res, 'Failed to fetch mentorship requests', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

const updateAdminMentorshipStatus = async (req, res) => {
  try {
    const reqDoc = await MentorshipRequest.findById(req.params.id).populate('mentorAlumniId', 'email name');
    if (!reqDoc) return sendError(res, 'Mentorship request not found', HTTP_STATUS.NOT_FOUND);
    if (reqDoc.institutionId && !canAccessInstitution(req.admin, reqDoc.institutionId)) {
      return sendError(res, 'Forbidden for this institution', HTTP_STATUS.FORBIDDEN);
    }

    const { status, responseNote, isReportedAbuse, abuseReason } = req.body || {};
    if (status) {
      const upper = String(status).toUpperCase();
      if (!MENTORSHIP_STATUSES.includes(upper)) {
        return sendError(res, 'Invalid mentorship status', HTTP_STATUS.BAD_REQUEST);
      }
      reqDoc.status = upper;
    }
    if (responseNote !== undefined) reqDoc.responseNote = String(responseNote).trim();
    if (isReportedAbuse !== undefined) reqDoc.isReportedAbuse = Boolean(isReportedAbuse);
    if (abuseReason !== undefined) reqDoc.abuseReason = String(abuseReason).trim();
    reqDoc.reviewedBy = req.admin.id;
    await reqDoc.save();

    if (reqDoc.status === 'ACCEPTED' || reqDoc.status === 'DECLINED') {
      await notifyEvent({
        recipientEmail: reqDoc.requesterEmail,
        institutionId: reqDoc.institutionId || null,
        eventType: reqDoc.status === 'ACCEPTED' ? 'MENTORSHIP_ACCEPTED' : 'MENTORSHIP_DECLINED',
        title: `Mentorship Request ${reqDoc.status === 'ACCEPTED' ? 'Accepted' : 'Update'}`,
        message:
          reqDoc.responseNote ||
          `Your mentorship request with ${reqDoc.mentorAlumniId?.name || 'mentor'} is now ${reqDoc.status}.`,
        destinationUrl: '/mentorship',
        dedupeKey: `mentorship-status-${reqDoc._id}-${reqDoc.status}`
      });
    }

    return sendSuccess(res, reqDoc, HTTP_STATUS.OK, 'Mentorship request updated');
  } catch (err) {
    console.error('Error updating mentorship request:', err);
    return sendError(res, 'Failed to update mentorship request', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/* ============================================================================
 * PHASE 14 — DYNAMIC HOMEPAGE AGGREGATED PAYLOAD
 * ========================================================================== */

const getHomeData = async (req, res) => {
  try {
    const now = new Date();
    const basePubFilter = publicAlumniFilter();

    const [
      settingsDoc,
      institutions,
      featuredExplicit,
      totalPublished,
      mentorsCount,
      successStories,
      upcomingEvents,
      latestOpportunities,
      announcements,
      gallery
    ] = await Promise.all([
      WebsiteSettings.findOne({ singletonKey: 'global' }).lean(),
      Institution.find({ isActive: true })
        .select('name shortName slug institutionCode establishedYear description address contactEmail contactPhone website')
        .sort({ establishedYear: 1 }),
      Alumni.find({ ...basePubFilter, isFeatured: true })
        .sort({ featuredOrder: 1, updatedAt: -1 })
        .limit(6)
        .select(PUBLIC_INTERNAL_EXCLUSION)
        .populate('institutionId', 'name shortName slug')
        .populate('departmentId', 'name shortName slug'),
      Alumni.countDocuments(basePubFilter),
      Alumni.countDocuments({ ...basePubFilter, availableForMentorship: true }),
      SuccessStory.find({ approvalStatus: 'APPROVED', publicationStatus: 'PUBLISHED' })
        .sort({ isFeatured: -1, achievementDate: -1 })
        .limit(3)
        .populate('institutionId', 'name shortName slug'),
      Event.find({
        publicationStatus: 'PUBLISHED',
        registrationStatus: { $ne: 'CANCELLED' },
        startDate: { $gte: now }
      })
        .sort({ startDate: 1 })
        .limit(3)
        .populate('institutionId', 'name shortName slug'),
      JobOpportunity.find({
        approvalStatus: 'APPROVED',
        applicationDeadline: { $gte: now }
      })
        .sort({ applicationDeadline: 1, createdAt: -1 })
        .limit(4)
        .populate('institutionId', 'name shortName slug'),
      Announcement.find({
        publicationStatus: 'PUBLISHED',
        publishDate: { $lte: now },
        $or: [{ expiryDate: null }, { expiryDate: { $gte: now } }]
      })
        .sort({ priority: -1, publishDate: -1 })
        .limit(4)
        .populate('institutionId', 'name shortName slug'),
      GalleryItem.find({ publicationStatus: 'PUBLISHED' })
        .sort({ displayOrder: 1, createdAt: -1 })
        .limit(8)
        .populate('institutionId', 'name shortName slug')
    ]);

    return sendSuccess(res, {
      settings: {
        hero: settingsDoc?.hero || {},
        sectionVisibility: settingsDoc?.sectionVisibility || {
          showStats: true,
          showInstitutions: true,
          showFeaturedAlumni: true,
          showSuccessStories: true,
          showEvents: true,
          showOpportunities: true,
          showMentorship: true,
          showGallery: true,
          showAnnouncements: true
        },
        socialLinks: settingsDoc?.socialLinks || DEFAULT_SOCIAL_LINKS
      },
      institutions,
      featuredAlumni: featuredExplicit.map((d) => sanitizePublicAlumni(d)),
      counts: {
        publishedAlumni: totalPublished,
        mentorsAvailable: mentorsCount
      },
      successStories,
      upcomingEvents,
      latestOpportunities,
      announcements,
      gallery
    });
  } catch (err) {
    console.error('Error building home payload:', err);
    return sendError(res, 'Failed to fetch homepage content', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  listPublicStories,
  getPublicStoryBySlug,
  submitPublicStory,
  listAdminStories,
  createAdminStory,
  moderateStory,
  listPublicOpportunities,
  getPublicOpportunityBySlug,
  submitPublicOpportunity,
  reportOpportunity,
  listAdminOpportunities,
  createAdminOpportunity,
  moderateOpportunity,
  listPublicEvents,
  getPublicEventBySlug,
  registerForEvent,
  cancelEventRegistration,
  listAdminEvents,
  createAdminEvent,
  updateAdminEvent,
  cancelAdminEvent,
  getEventParticipants,
  markEventAttendance,
  listPublicAnnouncements,
  listAdminAnnouncements,
  createAdminAnnouncement,
  updateAdminAnnouncement,
  listPublicGallery,
  listAdminGallery,
  createAdminGalleryItem,
  deleteAdminGalleryItem,
  listPublicMentors,
  submitMentorshipRequest,
  listAdminMentorshipRequests,
  updateAdminMentorshipStatus,
  getHomeData
};
