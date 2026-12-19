const Joi = require('joi');
const { env } = require('../config/env');

const resilientRequestSchema = Joi.object({
  url: Joi.string()
    .trim()
    .uri({ scheme: ['http', 'https'] })
    .required()
    .messages({
      'string.empty': 'API URL is required.',
      'string.uri': 'Please provide a valid HTTP or HTTPS URL.',
      'any.required': 'API URL is required.',
    }),

  method: Joi.string()
    .uppercase()
    .valid('GET', 'POST', 'PUT', 'PATCH', 'DELETE')
    .default('GET')
    .messages({
      'any.only':
        'Method must be GET, POST, PUT, PATCH or DELETE.',
    }),

  payload: Joi.any().optional(),

  timeoutMs: Joi.number()
    .integer()
    .min(100)
    .max(env.maxTimeoutMs)
    .default(env.defaultTimeoutMs)
    .messages({
      'number.min': 'Timeout must be at least 100 milliseconds.',
      'number.max': `Timeout must not exceed ${env.maxTimeoutMs} milliseconds.`,
    }),

  maxRetries: Joi.number()
    .integer()
    .min(0)
    .max(env.maxRetries)
    .default(env.defaultMaxRetries)
    .messages({
      'number.min': 'Retry count cannot be negative.',
      'number.max': `Retry count must not exceed ${env.maxRetries}.`,
    }),

  fallbackData: Joi.any().optional(),

  idempotencyKey: Joi.string()
    .trim()
    .min(8)
    .max(128)
    .optional()
    .messages({
      'string.min':
        'Idempotency key must be at least 8 characters.',
      'string.max':
        'Idempotency key must not exceed 128 characters.',
    }),
})
  .custom((value, helpers) => {
    const unsafeMethod = ['POST', 'PATCH'].includes(value.method);

    if (
      unsafeMethod &&
      value.maxRetries > 0 &&
      !value.idempotencyKey
    ) {
      return helpers.message({
        custom:
          'An idempotency key is required when retrying POST or PATCH requests.',
      });
    }

    return value;
  })
  .required();

module.exports = { resilientRequestSchema };