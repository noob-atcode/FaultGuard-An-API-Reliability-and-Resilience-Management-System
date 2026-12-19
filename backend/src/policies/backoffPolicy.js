const { env } = require('../config/env');

const calculateBackoff = ({
  attempt,
  retryAfterMs = null,
  random = Math.random,
  baseDelayMs = env.baseBackoffMs,
  maxDelayMs = env.maxBackoffMs,
}) => {
  if (
    Number.isFinite(retryAfterMs) &&
    retryAfterMs >= 0
  ) {
    return Math.min(retryAfterMs, maxDelayMs);
  }

  const exponentialDelay = Math.min(
    baseDelayMs * 2 ** Math.max(0, attempt - 1),
    maxDelayMs,
  );

  const minimumDelay = exponentialDelay / 2;
  const jitter = random() * minimumDelay;

  return Math.round(minimumDelay + jitter);
};

module.exports = { calculateBackoff };