const crypto = require('crypto');
const Joi = require('joi');
const ContactEnquiry = require('../models/ContactEnquiry');
const { ENQUIRY_CATEGORIES, ENQUIRY_STATUSES } = require('../models/ContactEnquiry');
const Institution = require('../models/Institution');
const { normalizePhone } = require('../utils/phone');
const { parsePagination } = require('../utils/query');
const { sendSuccess, sendError } = require('../utils/responseHelper');
const { HTTP_STATUS, ERROR_MESSAGES } = require('../constants');

const contactSubmitSchema = Joi.object({
  institutionId: Joi.string().trim().pattern(/^[0-9a-fA-F]{24}$/).allow('', null).optional(),
  name: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Your full name is required',
    'string.min': 'Name must be at least 2 characters'
  }),
  email: Joi.string().trim().email().required().messages({
    'string.empty': 'Email address is required',
    'string.email': 'Please enter a valid email address'
  }),
  countryCode: Joi.string().trim().pattern(/^\+?\d{1,4}$/).allow('', null).optional(),
  phone: Joi.string().trim().allow('', null).max(30).optional(),
  category: Joi.string().valid(...ENQUIRY_CATEGORIES).required().messages({
    'any.only': 'Please select a valid enquiry category'
  }),
  subject: Joi.string().trim().min(3).max(150).required().messages({
    'string.empty': 'Subject is required',
    'string.min': 'Subject must be at least 3 characters'
  }),
  message: Joi.string().trim().min(10).max(2000).required().messages({
    'string.empty': 'Message is required',
    'string.min': 'Message must be at least 10 characters'
  }),
  website: Joi.string().allow('', null).optional() // honeypot
});

/**
 * POST /api/contact - Submit public contact enquiry
 */
const submitContactEnquiry = async (req, res) => {
  try {
    const body = req.body || {};

    // Silently drop honeypot bot submissions
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      return sendSuccess(
        res,
        { received: true },
        HTTP_STATUS.OK,
        'Thank you for reaching out. Your enquiry has been recorded.'
      );
    }

    const { error, value } = contactSubmitSchema.validate(body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message
      }));
      return sendError(res, ERROR_MESSAGES.VALIDATION_FAILED, HTTP_STATUS.BAD_REQUEST, details);
    }

    const phoneResult = normalizePhone(value.phone, value.countryCode || '+91');
    if (!phoneResult.valid) {
      return sendError(
        res,
        phoneResult.error || 'Invalid phone number',
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'phone', message: phoneResult.error || 'Invalid phone number' }]
      );
    }

    let resolvedInstitutionId = null;
    if (value.institutionId) {
      const inst = await Institution.findOne({ _id: value.institutionId, isActive: true }).select('_id');
      if (!inst) {
        return sendError(
          res,
          'Selected institution is invalid',
          HTTP_STATUS.BAD_REQUEST,
          [{ field: 'institutionId', message: 'Selected institution is invalid' }]
        );
      }
      resolvedInstitutionId = inst._id;
    }

    const rawIp = String(req.ip || req.headers['x-forwarded-for'] || '');
    const ipHash = rawIp
      ? crypto.createHash('sha256').update(rawIp).digest('hex').slice(0, 32)
      : '';

    const enquiry = await ContactEnquiry.create({
      institutionId: resolvedInstitutionId,
      name: value.name,
      email: value.email.toLowerCase(),
      phone: phoneResult.e164,
      category: value.category,
      subject: value.subject,
      message: value.message,
      status: 'NEW',
      ipHash
    });

    return sendSuccess(
      res,
      {
        id: enquiry._id,
        status: enquiry.status,
        createdAt: enquiry.createdAt
      },
      HTTP_STATUS.CREATED,
      'Thank you for contacting us. Your enquiry has been submitted to the administration desk.'
    );
  } catch (err) {
    console.error('Error submitting contact enquiry:', err);
    return sendError(res, 'Failed to submit enquiry. Please try again.', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * GET /api/admin/enquiries - Admin list of contact enquiries
 */
const listContactEnquiries = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
    const filter = {};

    const statusParam = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
    if (statusParam && ENQUIRY_STATUSES.includes(statusParam)) {
      filter.status = statusParam;
    }

    if (typeof req.query.institutionId === 'string' && /^[0-9a-fA-F]{24}$/.test(req.query.institutionId)) {
      filter.institutionId = req.query.institutionId;
    }

    const [enquiries, total] = await Promise.all([
      ContactEnquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('institutionId', 'name shortName slug'),
      ContactEnquiry.countDocuments(filter)
    ]);

    return sendSuccess(res, enquiries, HTTP_STATUS.OK, null, {
      total,
      page,
      pages: total > 0 ? Math.ceil(total / limit) : 0,
      limit
    });
  } catch (err) {
    console.error('Error listing contact enquiries:', err);
    return sendError(res, 'Failed to fetch enquiries', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

/**
 * PUT /api/admin/enquiries/:id/status - Update enquiry review status
 */
const updateContactEnquiryStatus = async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return sendError(res, 'Enquiry not found', HTTP_STATUS.NOT_FOUND);
    }

    const nextStatus = typeof req.body?.status === 'string' ? req.body.status.toUpperCase() : '';
    if (!ENQUIRY_STATUSES.includes(nextStatus)) {
      return sendError(
        res,
        'Invalid enquiry status',
        HTTP_STATUS.BAD_REQUEST,
        [{ field: 'status', message: `Status must be one of ${ENQUIRY_STATUSES.join(', ')}` }]
      );
    }

    const updated = await ContactEnquiry.findByIdAndUpdate(
      id,
      {
        $set: {
          status: nextStatus,
          reviewedBy: req.admin.id,
          reviewedAt: new Date()
        }
      },
      { new: true }
    ).populate('institutionId', 'name shortName slug');

    if (!updated) {
      return sendError(res, 'Enquiry not found', HTTP_STATUS.NOT_FOUND);
    }

    return sendSuccess(res, updated, HTTP_STATUS.OK, 'Enquiry status updated');
  } catch (err) {
    console.error('Error updating contact enquiry:', err);
    return sendError(res, 'Failed to update enquiry', HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

module.exports = {
  submitContactEnquiry,
  listContactEnquiries,
  updateContactEnquiryStatus
};
