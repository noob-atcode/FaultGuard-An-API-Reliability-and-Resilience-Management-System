const { logger } = require('../config/logger');

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Request body contains invalid JSON.',
      code: 'INVALID_JSON',
      requestId: req.id,
    });
  }

  const statusCode = Number.isInteger(error.statusCode)
    ? error.statusCode
    : 500;

  if (statusCode >= 500) {
    logger.error(
      {
        err: error,
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
      },
      'Request failed unexpectedly',
    );
  }

  const response = {
    success: false,
    message:
      statusCode >= 500 && !error.isOperational
        ? 'Something went wrong. Please try again.'
        : error.message ||
          'Something went wrong. Please try again.',
    code:
      error.code ||
      (statusCode >= 500
        ? 'INTERNAL_SERVER_ERROR'
        : 'REQUEST_FAILED'),
    requestId: req.id,
  };

  if (statusCode < 500 && error.errors) {
    response.errors = error.errors;
  }

  return res.status(statusCode).json(response);
};

module.exports = { errorHandler };