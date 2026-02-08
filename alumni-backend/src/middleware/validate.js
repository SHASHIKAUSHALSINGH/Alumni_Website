const Joi = require('joi');

// Validation schema for alumni submission
const alumniSubmitSchema = Joi.object({
  firstName: Joi.string().required().min(1).max(50).messages({
    'string.empty': 'First name is required',
    'string.min': 'First name must be at least 1 character',
    'string.max': 'First name cannot exceed 50 characters'
  }),
  lastName: Joi.string().required().min(1).max(50).messages({
    'string.empty': 'Last name is required',
    'string.min': 'Last name must be at least 1 character',
    'string.max': 'Last name cannot exceed 50 characters'
  }),
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'string.empty': 'Email is required'
  }),
  phone: Joi.string().allow('', null).optional(),
  batch: Joi.string().required().messages({
    'string.empty': 'Batch/Year is required'
  }),
  department: Joi.string().required().valid(
    'Computer Science',
    'Mechanical Engineering',
    'Electronics Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'Chemical Engineering',
    'Physics',
    'Mathematics',
    'Chemistry',
    'Other'
  ).messages({
    'string.empty': 'Department is required',
    'any.only': 'Invalid department selected'
  }),
  currentRole: Joi.string().allow('', null).max(100).optional(),
  currentCompany: Joi.string().allow('', null).max(200).optional(),
  location: Joi.string().allow('', null).optional(),
  linkedin: Joi.string().allow('', null).optional(),
  bio: Joi.string().allow('', null).max(500).optional()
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

// Validate function
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const errors = error.details.map(err => ({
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
