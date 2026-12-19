const {
  shouldRetry,
} =require('../../src/policies/retryPolicy');

describe('shouldRetry', () => {
  it('retries a temporary 503 response', () => {
    expect(
      shouldRetry({
        attempt: 1,
        maxRetries: 3,
        method: 'GET',
        statusCode: 503,
      }),
    ).toBe(true);
  });

  it('does not retry a permanent 400 response', () => {
    expect(
      shouldRetry({
        attempt: 1,
        maxRetries: 3,
        method: 'GET',
        statusCode: 400,
      }),
    ).toBe(false);
  });

  it('does not retry after the maximum retries', () => {
    expect(
      shouldRetry({
        attempt: 4,
        maxRetries: 3,
        method: 'GET',
        statusCode: 503,
      }),
    ).toBe(false);
  });

  it('requires an idempotency key for POST retries', () => {
    expect(
      shouldRetry({
        attempt: 1,
        maxRetries: 3,
        method: 'POST',
        statusCode: 503,
      }),
    ).toBe(false);
  });
});