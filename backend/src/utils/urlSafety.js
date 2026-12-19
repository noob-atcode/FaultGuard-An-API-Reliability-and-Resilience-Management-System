const dns = require('node:dns/promises');
const net = require('node:net');

const { AppError } = require('../errors/AppError');
const { env } = require('../config/env');

const isPrivateIpv4 = (address) => {
  const parts = address.split('.').map(Number);

  if (parts.length !== 4 || parts.some(Number.isNaN)) {
    return false;
  }

  const [first, second] = parts;

  return (
    first === 0 ||
    first === 10 ||
    first === 127 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    first >= 224
  );
};

const isPrivateIpv6 = (address) => {
  const normalized = address.toLowerCase();

  return (
    normalized === '::1' ||
    normalized === '::' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  );
};

const isPrivateIp = (address) => {
  const ipVersion = net.isIP(address);

  if (ipVersion === 4) {
    return isPrivateIpv4(address);
  }

  if (ipVersion === 6) {
    return isPrivateIpv6(address);
  }

  return false;
};

const validateUrlSafety = async (rawUrl) => {
  let parsedUrl;

  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    throw new AppError('Please provide a valid API URL.', 400, {
      code: 'INVALID_API_URL',
    });
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    throw new AppError(
      'Only HTTP and HTTPS API URLs are allowed.',
      400,
      { code: 'UNSUPPORTED_URL_PROTOCOL' },
    );
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new AppError(
      'Credentials must not be included in the API URL.',
      400,
      { code: 'URL_CREDENTIALS_NOT_ALLOWED' },
    );
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  if (
    env.allowedApiHosts.length > 0 &&
    !env.allowedApiHosts.includes(hostname)
  ) {
    throw new AppError(
      'The requested API hostname is not allowed.',
      400,
      { code: 'API_HOST_NOT_ALLOWED' },
    );
  }

  if (env.allowPrivateNetworks) {
    return parsedUrl;
  }

  if (hostname === 'localhost') {
    throw new AppError(
      'Private network URLs are not allowed.',
      400,
      { code: 'PRIVATE_NETWORK_NOT_ALLOWED' },
    );
  }

  let addresses;

  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch (error) {
    throw new AppError(
      'The API hostname could not be resolved.',
      400,
      {
        code: 'API_HOST_RESOLUTION_FAILED',
        cause: error,
      },
    );
  }

  if (
    addresses.length === 0 ||
    addresses.some(({ address }) => isPrivateIp(address))
  ) {
    throw new AppError(
      'Private network URLs are not allowed.',
      400,
      { code: 'PRIVATE_NETWORK_NOT_ALLOWED' },
    );
  }

  return parsedUrl;
};

module.exports = {
  isPrivateIp,
  validateUrlSafety,
};