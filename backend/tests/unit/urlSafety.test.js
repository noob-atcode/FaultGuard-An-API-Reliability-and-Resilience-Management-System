const {
  isPrivateIp,
} = require('../../src/utils/urlSafety');

describe('isPrivateIp', () => {
  it('detects private IPv4 addresses', () => {
    expect(isPrivateIp('127.0.0.1')).toBe(true);
    expect(isPrivateIp('10.0.0.1')).toBe(true);
    expect(isPrivateIp('192.168.1.1')).toBe(true);
  });

  it('allows public IPv4 addresses', () => {
    expect(isPrivateIp('8.8.8.8')).toBe(false);
  });

  it('detects local IPv6 addresses', () => {
    expect(isPrivateIp('::1')).toBe(true);
  });
});