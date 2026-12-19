const { performance } = require('node:perf_hooks');

const { AppError } = require('../errors/AppError');

const parseResponseBody = async (response) => {
  const text = await response.text();

  if (!text) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(text);
    } catch {
      return {
        raw: text,
        parseWarning: 'Response was not valid JSON.',
      };
    }
  }

  return text;
};

const executeExternalRequest = async ({
  url,
  method,
  payload,
  timeoutMs,
  requestId,
  attempt,
  idempotencyKey,
}) => {
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  const startedAt = performance.now();

  const headers = {
    Accept: 'application/json',
    'X-Request-ID': requestId,
    'X-Retry-Attempt': String(attempt),
  };

  if (payload !== undefined && method !== 'GET') {
    headers['Content-Type'] = 'application/json';
  }

  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body:
        payload !== undefined && method !== 'GET'
          ? JSON.stringify(payload)
          : undefined,
      signal: controller.signal,
    });

    const data = await parseResponseBody(response);

    return {
      ok: response.ok,
      statusCode: response.status,
      headers: response.headers,
      data,
      durationMs: Math.round(performance.now() - startedAt),
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new AppError(
        `External API request timed out after ${timeoutMs}ms.`,
        504,
        {
          code: 'UPSTREAM_TIMEOUT',
          retryable: true,
          cause: error,
        },
      );
    }

    throw new AppError(
      'Unable to connect to the external API.',
      502,
      {
        code: 'UPSTREAM_NETWORK_ERROR',
        retryable: true,
        cause: error,
      },
    );
  } finally {
    clearTimeout(timeoutId);
  }
};

module.exports = { executeExternalRequest };