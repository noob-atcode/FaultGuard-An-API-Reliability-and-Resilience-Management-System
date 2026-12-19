const { AppError } = require('../errors/AppError');
const mockApiService = require('../services/mockApiService');
const { sleep } = require('../utils/sleep');

const ALLOWED_SCENARIOS = new Set([
  'success',
  'timeout',
  'rate-limit',
  'server-error',
  'unavailable',
  'flaky',
]);

const parseInteger = (
  value,
  fallback,
  minimum,
  maximum,
  fieldName,
) => {
  if (value === undefined) {
    return fallback;
  }

  const parsedValue = Number(value);

  if (
    !Number.isInteger(parsedValue) ||
    parsedValue < minimum ||
    parsedValue > maximum
  ) {
    throw new AppError(
      `${fieldName} must be between ${minimum} and ${maximum}.`,
      400,
      { code: 'INVALID_MOCK_CONFIGURATION' },
    );
  }

  return parsedValue;
};

const execute = async (req, res) => {
  const { scenario } = req.params;

  if (!ALLOWED_SCENARIOS.has(scenario)) {
    throw new AppError('Unknown mock API scenario.', 404, {
      code: 'MOCK_SCENARIO_NOT_FOUND',
    });
  }

  const delayMs = parseInteger(
    req.query.delayMs,
    scenario === 'timeout' ? 5000 : 0,
    0,
    30000,
    'delayMs',
  );

  const failures = parseInteger(
    req.query.failures,
    2,
    0,
    10,
    'failures',
  );

  const failureStatus = parseInteger(
    req.query.failureStatus,
    503,
    400,
    599,
    'failureStatus',
  );

  if (delayMs > 0) {
    await sleep(delayMs);
  }

  const result = mockApiService.executeScenario({
    scenario,
    scenarioId: req.query.scenarioId,
    requestId: req.get('x-request-id') || req.id,
    failures,
    failureStatus,
  });

  if (result.retryAfter) {
    res.setHeader('Retry-After', result.retryAfter);
  }

  return res.status(result.statusCode).json({
    ...result.data,
    mockAttempt: result.attempt,
    scenario,
  });
};

const reset = (req, res) => {
  mockApiService.resetScenarios();

  return res.status(200).json({
    success: true,
    message: 'Mock API scenarios reset successfully.',
  });
};

module.exports = {
  execute,
  reset,
};