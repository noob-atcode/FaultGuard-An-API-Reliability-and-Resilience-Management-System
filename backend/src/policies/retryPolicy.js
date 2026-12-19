const {
  RETRYABLE_STATUS_CODES,
} = require('../constants/retryableStatusCodes');

const IDEMPOTENT_METHODS = new Set([
  'GET',
  'HEAD',
  'OPTIONS',
  'PUT',
  'DELETE',
]);

const canRetryMethod = (method, idempotencyKey) => {
  if (IDEMPOTENT_METHODS.has(method)) {
    return true;
  }

  return Boolean(idempotencyKey);
};

const shouldRetry = ({
  attempt,
  maxRetries,
  method,
  idempotencyKey,
  statusCode,
  error,
}) => {
  if (attempt > maxRetries) {
    return false;
  }

  if (!canRetryMethod(method, idempotencyKey)) {
    return false;
  }

  if (error) {
    return error.retryable === true;
  }

  return RETRYABLE_STATUS_CODES.has(statusCode);
};

module.exports = {
  canRetryMethod,
  shouldRetry,
};