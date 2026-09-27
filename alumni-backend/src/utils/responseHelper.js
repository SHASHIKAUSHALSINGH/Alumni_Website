const { HTTP_STATUS } = require('../constants');

const sendSuccess = (res, data, statusCode = HTTP_STATUS.OK, message = null, pagination = null) => {
  const response = {
    success: true
  };

  if (message) response.message = message;
  if (data !== undefined) response.data = data;
  if (pagination) response.pagination = pagination;

  return res.status(statusCode).json(response);
};

const sendError = (res, error, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, details = null) => {
  const response = {
    success: false,
    error
  };

  if (details) response.details = details;

  return res.status(statusCode).json(response);
};

module.exports = {
  sendSuccess,
  sendError
};
