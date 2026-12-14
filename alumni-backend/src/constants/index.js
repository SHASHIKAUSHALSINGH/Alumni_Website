const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503
};

const ERROR_MESSAGES = {
  ALUMNI_NOT_FOUND: 'Alumni not found',
  INVALID_CREDENTIALS: 'Invalid credentials',
  EMAIL_EXISTS: 'An alumni with this email already exists',
  VALIDATION_FAILED: 'Validation failed',
  FETCH_ALUMNI_FAILED: 'Failed to fetch alumni',
  SEARCH_FAILED: 'Search failed',
  DIRECTORY_UNAVAILABLE: 'Alumni directory is temporarily unavailable. Please try again.',
  SERVICE_UNAVAILABLE: 'Service temporarily unavailable',
  SUBMIT_FAILED: 'Failed to submit registration. Please try again.',
  LOGIN_FAILED: 'Login failed. Please try again.',
  UPDATE_FAILED: 'Failed to update alumni',
  DELETE_FAILED: 'Failed to delete alumni',
  APPROVE_FAILED: 'Failed to approve alumni',
  REJECT_FAILED: 'Failed to reject alumni',
  SERVER_ERROR: 'Something went wrong'
};

const ALUMNI_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

module.exports = {
  HTTP_STATUS,
  ERROR_MESSAGES,
  ALUMNI_STATUS
};
