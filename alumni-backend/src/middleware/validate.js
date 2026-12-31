const Joi = require('joi');
const { EMPLOYMENT_SECTORS, MENTORSHIP_TOPICS } = require('../models/Alumni');

// Validation schema for alumni submission
const alumniSubmitSchema = Joi.object({
  firstName: Joi.string().trim().required().min(1).max(50).messages({
    'string.empty': 'First name is required',
    'any.required': 'First name is required',
    'string.min': 'First name must be at least 1 character',
    'string.max': 'First name cannot exceed 50 characters'
  }),
  lastName: Joi.string().trim().required().min(1).max(50).messages({
    'string.empty': 'Last name is required',
    'any.required': 'Last name is required',
    'string.min': 'Last name must be at least 1 character',
    'string.max': 'Last name cannot exceed 50 characters'
  }),
  email: Joi.string().trim().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'string.empty': 'Email is required',
    'any.required': 'Email is required'
  }),
  countryCode: Joi.string().trim().pattern(/^\+?\d{1,4}$/).allow('', null).optional(),
  phone: Joi.string().trim().required().min(7).max(30).messages({
    'string.empty': 'Mobile number is required',
    'any.required': 'Mobile number is required',
    'string.min': 'Please provide a valid mobile number'
  }),
  institutionId: Joi.string().trim().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.empty': 'Institution is required',
    'any.required': 'Institution is required',
    'string.pattern.base': 'Invalid institution selected'
  }),
  departmentId: Joi.string().trim().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.empty': 'Department is required',
    'any.required': 'Department is required',
    'string.pattern.base': 'Invalid department selected'
  }),
  batch: Joi.string().trim().pattern(/^\d{4}$/).required().messages({
    'string.empty': 'Batch/Year is required',
    'any.required': 'Batch/Year is required',
    'string.pattern.base': 'Batch must be a valid 4-digit graduation year'
  }),
  enrollmentNumber: Joi.string().trim().allow('', null).max(60).optional(),
  currentStatus: Joi.string().trim().required().min(2).max(120).messages({
    'string.empty': 'Current status is required',
    'any.required': 'Current status is required'
  }),
  currentRole: Joi.string().trim().allow('', null).max(100).optional(),
  currentCompany: Joi.string().trim().allow('', null).max(200).optional(),
  employmentSector: Joi.string().trim().valid(...EMPLOYMENT_SECTORS, '', null).optional(),
  location: Joi.string().trim().allow('', null).max(150).optional(),
  hometown: Joi.string().trim().required().min(2).max(200).messages({
    'string.empty': 'Home town is required',
    'any.required': 'Home town is required'
  }),
  linkedin: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).max(300).optional().messages({
    'string.uri': 'LinkedIn profile URL must start with http:// or https://'
  }),
  githubUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).max(300).optional(),
  portfolioUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).allow('', null).max(300).optional(),
  bio: Joi.string().trim().allow('', null).max(1000).optional(),
  skills: Joi.alternatives().try(Joi.array().items(Joi.string().trim().max(60)), Joi.string().allow('', null)).optional(),
  availableForMentorship: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false')).optional(),
  availableForReferrals: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false')).optional(),
  availableForGuestLecture: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false')).optional(),
  allowContactRequests: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false')).optional(),
  mentorshipTopics: Joi.alternatives().try(
    Joi.array().items(Joi.string().valid(...MENTORSHIP_TOPICS)),
    Joi.string().allow('', null)
  ).optional(),
  submissionKey: Joi.string().trim().allow('', null).max(100).optional()
});

// Validation schema for admin login
const adminLoginSchema = Joi.object({
  username: Joi.string().required().messages({
    'string.empty': 'Username is required'
  }),
  password: Joi.string().required().messages({
    'string.empty': 'Password is required'
  })
});

// Validation schema for rejecting alumni
const rejectSchema = Joi.object({
  reason: Joi.string().required().min(10).max(500).messages({
    'string.empty': 'Rejection reason is required',
    'string.min': 'Rejection reason must be at least 10 characters',
    'string.max': 'Rejection reason cannot exceed 500 characters'
  })
});

// Validate middleware factory
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });

    if (error) {
      const errors = error.details.map((err) => ({
        field: err.path.join('.'),
        message: err.message
      }));

      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors
      });
    }

    req.validatedBody = value;
    next();
  };
};

module.exports = {
  alumniSubmitSchema,
  adminLoginSchema,
  rejectSchema,
  validate
};
