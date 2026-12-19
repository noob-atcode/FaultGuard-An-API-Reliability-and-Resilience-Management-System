const {
  executeExternalRequest,
} = require('../clients/externalApiClient');

const { AppError } = require('../errors/AppError');
const {
  shouldRetry,
} = require('../policies/retryPolicy');

const {
  calculateBackoff,
} = require('../policies/backoffPolicy');

const {
  parseRetryAfter,
} = require('../utils/parseRetryAfter');

const { sleep } = require('../utils/sleep');
const {
  validateUrlSafety,
} = require('../utils/urlSafety');

const sanitizeUrlForLogs = (rawUrl) => {
  const parsedUrl = new URL(rawUrl);
  return `${parsedUrl.origin}${parsedUrl.pathname}`;
};

const execute = async ({
  request,
  requestId,
  logger,
}) => {
  const {
    url,
    method,
    payload,
    timeoutMs,
    maxRetries,
    fallbackData,
    idempotencyKey,
  } = request;

  await validateUrlSafety(url);

  const safeLogUrl = sanitizeUrlForLogs(url);
  const hasFallback = Object.prototype.hasOwnProperty.call(
    request,
    'fallbackData',
  );

  let attempt = 0;
  let lastFailure = null;

  while (attempt <= maxRetries) {
    attempt += 1;

    logger.info(
      {
        requestId,
        attempt,
        maxAttempts: maxRetries + 1,
        method,
        target: safeLogUrl,
        timeoutMs,
      },
      'External API attempt started',
    );

    try {
      const response = await executeExternalRequest({
        url,
        method,
        payload,
        timeoutMs,
        requestId,
        attempt,
        idempotencyKey,
      });

      if (response.ok) {
        logger.info(
          {
            requestId,
            attempt,
            statusCode: response.statusCode,
            durationMs: response.durationMs,
          },
          'External API request succeeded',
        );

        return {
          success: true,
          degraded: false,
          source: 'external-api',
          attempts: attempt,
          upstreamStatus: response.statusCode,
          data: response.data,
          requestId,
        };
      }

      lastFailure = {
        statusCode: response.statusCode,
        code: `UPSTREAM_HTTP_${response.statusCode}`,
        message: `External API returned status ${response.statusCode}.`,
      };

      const retryAllowed = shouldRetry({
        attempt,
        maxRetries,
        method,
        idempotencyKey,
        statusCode: response.statusCode,
      });

      logger.warn(
        {
          requestId,
          attempt,
          statusCode: response.statusCode,
          durationMs: response.durationMs,
          retryAllowed,
        },
        'External API returned an unsuccessful response',
      );

      if (!retryAllowed) {
        break;
      }

      const retryAfterMs = parseRetryAfter(
        response.headers.get('retry-after'),
      );

      const backoffMs = calculateBackoff({
        attempt,
        retryAfterMs,
      });

      logger.info(
        {
          requestId,
          attempt,
          backoffMs,
          nextAttempt: attempt + 1,
        },
        'Waiting before retry',
      );

      await sleep(backoffMs);
    } catch (error) {
      lastFailure = {
        statusCode: error.statusCode || 502,
        code: error.code || 'UPSTREAM_REQUEST_FAILED',
        message: error.message,
      };

      const retryAllowed = shouldRetry({
        attempt,
        maxRetries,
        method,
        idempotencyKey,
        error,
      });

      logger.warn(
        {
          requestId,
          attempt,
          code: lastFailure.code,
          retryAllowed,
        },
        'External API attempt failed',
      );

      if (!retryAllowed) {
        break;
      }

      const backoffMs = calculateBackoff({ attempt });

      logger.info(
        {
          requestId,
          attempt,
          backoffMs,
          nextAttempt: attempt + 1,
        },
        'Waiting before retry',
      );

      await sleep(backoffMs);
    }
  }

  if (hasFallback) {
    logger.warn(
      {
        requestId,
        attempts: attempt,
        failureCode: lastFailure?.code,
      },
      'Returning fallback data',
    );

    return {
      success: true,
      degraded: true,
      source: 'fallback',
      attempts: attempt,
      message:
        'External API failed. Fallback data returned.',
      failure: {
        code:
          lastFailure?.code || 'UPSTREAM_REQUEST_FAILED',
        message:
          lastFailure?.message ||
          'External API request failed.',
      },
      data: fallbackData,
      requestId,
    };
  }

  const isTimeout =
    lastFailure?.code === 'UPSTREAM_TIMEOUT';

  throw new AppError(
    lastFailure?.message ||
      'External API request failed after all attempts.',
    isTimeout ? 504 : 502,
    {
      code:
        lastFailure?.code || 'UPSTREAM_REQUEST_FAILED',
    },
  );
};

module.exports = { execute };