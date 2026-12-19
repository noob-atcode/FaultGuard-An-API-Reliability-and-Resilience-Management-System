const scenarioAttempts = new Map();

const SUCCESS_RESPONSE = {
  message: 'Mock external API request succeeded.',
};

const getAttempt = (key) => {
  const attempt = (scenarioAttempts.get(key) || 0) + 1;
  scenarioAttempts.set(key, attempt);
  return attempt;
};

const executeScenario = ({
  scenario,
  scenarioId,
  requestId,
  failures,
  failureStatus,
}) => {
  const key = `${scenario}:${scenarioId || requestId}`;
  const attempt = getAttempt(key);

  if (scenario === 'success') {
    return {
      statusCode: 200,
      attempt,
      data: SUCCESS_RESPONSE,
    };
  }

  if (scenario === 'rate-limit') {
    return {
      statusCode: 429,
      attempt,
      retryAfter: '1',
      data: {
        message: 'Rate limit exceeded.',
      },
    };
  }

  if (scenario === 'server-error') {
    return {
      statusCode: 500,
      attempt,
      data: {
        message: 'Mock internal server error.',
      },
    };
  }

  if (scenario === 'unavailable') {
    return {
      statusCode: 503,
      attempt,
      data: {
        message: 'Mock service temporarily unavailable.',
      },
    };
  }

  if (scenario === 'flaky') {
    if (attempt <= failures) {
      return {
        statusCode: failureStatus,
        attempt,
        data: {
          message: `Mock failure ${attempt} of ${failures}.`,
        },
      };
    }

    return {
      statusCode: 200,
      attempt,
      data: {
        ...SUCCESS_RESPONSE,
        recoveredAfterFailures: failures,
      },
    };
  }

  return {
    statusCode: 200,
    attempt,
    data: SUCCESS_RESPONSE,
  };
};

const resetScenarios = () => {
  scenarioAttempts.clear();
};

module.exports = {
  executeScenario,
  resetScenarios,
};