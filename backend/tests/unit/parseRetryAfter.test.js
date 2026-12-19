const {
  parseRetryAfter,
} = require('../../src/utils/parseRetryAfter');

describe('parseRetryAfter', () => {
  it('converts seconds to milliseconds', () => {
    expect(parseRetryAfter('2')).toBe(2000);
  });

  it('returns null for invalid values', () => {
    expect(parseRetryAfter('invalid')).toBeNull();
  });

  it('parses an HTTP date', () => {
    const now = Date.parse('2026-08-25T10:00:00.000Z');

    expect(
      parseRetryAfter(
        'Tue, 25 Aug 2026 10:00:05 GMT',
        now,
      ),
    ).toBe(5000);
  });
});