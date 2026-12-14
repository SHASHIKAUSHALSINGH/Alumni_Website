const rateLimit = require('express-rate-limit');

const shouldSkipInTest = () =>
  process.env.NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT_IN_TEST !== 'true';

// Login rate limiter - 5 attempts per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skip: shouldSkipInTest,
  message: {
    success: false,
    error: 'Too many login attempts. Please try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Submit rate limiter - 20 submissions per hour (relaxed for development)
const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  skip: shouldSkipInTest,
  message: {
    success: false,
    error: 'Too many submissions. Please try again after an hour.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Contact enquiry rate limiter - 5 enquiries per hour per IP
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  skip: shouldSkipInTest,
  message: {
    success: false,
    error: 'Too many contact requests. Please try again after an hour.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Search rate limiter - 60 requests per minute
const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  skip: shouldSkipInTest,
  message: {
    success: false,
    error: 'Too many requests. Please slow down.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  skip: shouldSkipInTest,
  message: {
    success: false,
    error: 'Too many requests. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  loginLimiter,
  submitLimiter,
  contactLimiter,
  searchLimiter,
  apiLimiter
};
