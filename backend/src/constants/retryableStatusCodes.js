const RETRYABLE_STATUS_CODES = new Set([
  408,
  429,
  500,
  502,
  503,
  504,
]);

module.exports = { RETRYABLE_STATUS_CODES };