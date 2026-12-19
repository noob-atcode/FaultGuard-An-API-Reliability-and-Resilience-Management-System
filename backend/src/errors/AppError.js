class AppError extends Error {
  constructor(message, statusCode = 500, options = {}) {
    super(message, { cause: options.cause });

    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = options.code || 'APPLICATION_ERROR';
    this.errors = options.errors || null;
    this.retryable = options.retryable ?? false;
    this.isOperational = options.isOperational ?? true;

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = { AppError };