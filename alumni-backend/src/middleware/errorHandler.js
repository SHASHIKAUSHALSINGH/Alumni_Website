const { HTTP_STATUS, ERROR_MESSAGES } = require('../constants');
const { isDatabaseUnavailableError, redactMongoUri } = require('../utils/dbError');

const notFoundHandler = (req, res) => {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    error: 'Endpoint not found'
  });
};

const globalErrorHandler = (err, req, res, next) => {
  console.error('Server Error:', redactMongoUri(err?.message || err));

  if (isDatabaseUnavailableError(err)) {
    res.set('Cache-Control', 'no-store');
    return res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
      success: false,
      error: ERROR_MESSAGES.SERVICE_UNAVAILABLE
    });
  }
  
  // Multer file size error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      error: 'File size too large. Maximum size is 5MB.'
    });
  }

  // Multer file type error
  if (err.message === 'Only image files are allowed!') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      error: err.message
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      error: 'Validation failed',
      details: errors
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      error: `${field} already exists`
    });
  }

  // Default error
  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? ERROR_MESSAGES.SERVER_ERROR 
      : err.message
  });
};

module.exports = {
  notFoundHandler,
  globalErrorHandler
};
