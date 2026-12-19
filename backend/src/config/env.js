const dotenv = require('dotenv');

dotenv.config({ quiet: true });

const parseInteger = (name, fallback, minimum, maximum) => {
  const rawValue = process.env[name];

  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }

  const value = Number(rawValue);

  if (
    !Number.isInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new Error(
      `${name} must be an integer between ${minimum} and ${maximum}.`,
    );
  }

  return value;
};

const parseBoolean = (value, fallback) => {
  if (value === undefined) {
    return fallback;
  }

  return value.toLowerCase() === 'true';
};

const parseList = (value) => {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
};

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',

  port: parseInteger('PORT', 5000, 1, 65535),

  logLevel: process.env.LOG_LEVEL || 'info',

  corsOrigins: parseList(process.env.CORS_ORIGIN || '*'),

  defaultTimeoutMs: parseInteger(
    'DEFAULT_TIMEOUT_MS',
    3000,
    100,
    30000,
  ),

  maxTimeoutMs: parseInteger(
    'MAX_TIMEOUT_MS',
    30000,
    100,
    120000,
  ),

  defaultMaxRetries: parseInteger(
    'DEFAULT_MAX_RETRIES',
    3,
    0,
    10,
  ),

  maxRetries: parseInteger('MAX_RETRIES', 5, 0, 10),

  baseBackoffMs: parseInteger(
    'BASE_BACKOFF_MS',
    300,
    1,
    10000,
  ),

  maxBackoffMs: parseInteger(
    'MAX_BACKOFF_MS',
    5000,
    1,
    60000,
  ),

  allowPrivateNetworks: parseBoolean(
    process.env.ALLOW_PRIVATE_NETWORKS,
    process.env.NODE_ENV !== 'production',
  ),

  allowedApiHosts: parseList(process.env.ALLOWED_API_HOSTS),
});

module.exports = { env };