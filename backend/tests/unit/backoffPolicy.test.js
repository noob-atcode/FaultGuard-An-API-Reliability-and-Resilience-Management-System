const {
  calculateBackoff,
} = require('../../src/policies/backoffPolicy');

describe('calculateBackoff', () => {
  it('calculates exponential backoff with controlled jitter', () => {
    const delay = calculateBackoff({
      attempt: 2,
      baseDelayMs: 100,
      maxDelayMs: 5000,
      random: () => 0,
    });

    expect(delay).toBe(100);
  });

  it('respects Retry-After', () => {
    const delay = calculateBackoff({
      attempt: 1,
      retryAfterMs: 2000,
      maxDelayMs: 5000,
    });

    expect(delay).toBe(2000);
  });

  it('caps delay at the configured maximum', () => {
    const delay = calculateBackoff({
      attempt: 10,
      baseDelayMs: 1000,
      maxDelayMs: 3000,
      random: () => 1,
    });

    expect(delay).toBe(3000);
  });
});