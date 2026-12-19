# API Timeout Resilience Service

A production-structured Node.js and Express service that calls external APIs safely and handles intermittent failures such as timeouts, rate limits and temporary service unavailability.

The service retries transient failures using exponential backoff with jitter, respects the `Retry-After` header and returns optional fallback data when the external API remains unavailable.

## Problem

External APIs can fail unpredictably because of:

- Network timeouts
- Rate limits
- Temporary service unavailability
- Server errors
- Connection failures

Retrying immediately or indefinitely can increase load and make the problem worse. This project demonstrates a controlled resilience strategy.

## Features

- Configurable API URL
- Configurable HTTP method and payload
- Configurable request timeout
- Configurable maximum retry count
- Exponential backoff
- Random jitter
- `Retry-After` support
- Retry only for transient failures
- Optional fallback response
- Deterministic mock failure scenarios
- Structured logs
- Request ID propagation
- URL and SSRF safety validation
- Idempotency protection for POST and PATCH retries
- Centralized error handling
- Graceful server shutdown
- Automated unit and integration tests

## Technology Stack

| Area | Technology |
|---|---|
| Runtime | Node.js 20+ |
| Framework | Express 5 |
| Validation | Joi |
| Logging | Pino and pino-http |
| Security | Helmet and CORS |
| Testing | Jest and Supertest |
| HTTP client | Native Fetch API |
| Timeout | AbortController |

## Architecture

```text
API Route
   ↓
Request ID Middleware
   ↓
Request Validation
   ↓
Controller
   ↓
Resilience Service
   ├── URL Safety
   ├── Retry Policy
   ├── Backoff Policy
   └── Fallback Decision
           ↓
External API Client
           ↓
External or Mock API
```

## Request lifecycle

1. Validate the incoming request.
2. Validate the target URL.
3. Start the first external API attempt.
4. Cancel the attempt if it exceeds the configured timeout.
5. Return immediately when the request succeeds.
6. Check whether the failure is retryable.
7. Calculate exponential backoff with jitter.
8. Respect `Retry-After` when the upstream API returns it.
9. Retry until the configured limit is reached.
10. Return fallback data or a final meaningful error.

## Retryable failures

The service retries:

```text
408 Request Timeout
429 Too Many Requests
500 Internal Server Error
502 Bad Gateway
503 Service Unavailable
504 Gateway Timeout
Network failures
Request timeouts
```

The service does not retry permanent errors such as:

```text
400 Bad Request
401 Unauthorized
403 Forbidden
404 Not Found
```

POST and PATCH requests are retried only when an idempotency key is supplied.

## Project Structure

```text
Demo2/
├── backend/
│   ├── src/
│   │   ├── clients/
│   │   ├── config/
│   │   ├── constants/
│   │   ├── controllers/
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── policies/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validations/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── integration/
│   │   └── unit/
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── postman/
├── README.md
└── prompt.md
```

## Requirements

Install:

- Node.js 20 or newer
- npm
- Git
- Postman or Thunder Client for manual testing

Check versions:

```bash
node --version
npm --version
git --version
```

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd <repository-folder>
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Create the environment file

On PowerShell:

```powershell
Copy-Item .env.example .env
```

On Windows Command Prompt:

```cmd
copy .env.example .env
```

On macOS or Linux:

```bash
cp .env.example .env
```

### 4. Start the server

```bash
npm run dev
```

Expected output:

```text
Server running on http://localhost:5000
```

## Environment Variables

```env
NODE_ENV=development
PORT=5000
LOG_LEVEL=info
CORS_ORIGIN=*

DEFAULT_TIMEOUT_MS=3000
MAX_TIMEOUT_MS=30000

DEFAULT_MAX_RETRIES=3
MAX_RETRIES=5

BASE_BACKOFF_MS=300
MAX_BACKOFF_MS=5000

ALLOW_PRIVATE_NETWORKS=true
ALLOWED_API_HOSTS=
```

`ALLOW_PRIVATE_NETWORKS=true` is used locally because the mock API runs on localhost. It should normally be disabled in production.

## API Endpoints

### Health check

```http
GET /api/v1/health
```

### Execute a resilient request

```http
POST /api/v1/resilient-request
Content-Type: application/json
```

### Reset mock scenario attempts

```http
POST /api/v1/mock/reset
```

### Available mock scenarios

```text
GET /api/v1/mock/success
GET /api/v1/mock/flaky
GET /api/v1/mock/timeout
GET /api/v1/mock/rate-limit
GET /api/v1/mock/server-error
GET /api/v1/mock/unavailable
```

## Postman Testing

Keep the backend terminal open so retry and backoff logs remain visible.

### Test 1: Health check

```http
GET http://localhost:5000/api/v1/health
```

Expected status:

```text
200 OK
```

### Test 2: Immediate success

```http
POST http://localhost:5000/api/v1/resilient-request
```

Body:

```json
{
  "url": "http://localhost:5000/api/v1/mock/success",
  "method": "GET",
  "timeoutMs": 2000,
  "maxRetries": 3
}
```

Expected:

```json
{
  "success": true,
  "degraded": false,
  "source": "external-api",
  "attempts": 1
}
```

### Test 3: Fail twice and then succeed

Reset the mock state:

```http
POST http://localhost:5000/api/v1/mock/reset
```

Send:

```json
{
  "url": "http://localhost:5000/api/v1/mock/flaky?failures=2&scenarioId=postman-flaky",
  "method": "GET",
  "timeoutMs": 2000,
  "maxRetries": 3,
  "fallbackData": {
    "message": "Fallback response"
  }
}
```

Expected:

```text
attempts: 3
source: external-api
degraded: false
```

The console should display the first two failures, backoff delays and the successful third attempt.

### Test 4: Service unavailable with fallback

```json
{
  "url": "http://localhost:5000/api/v1/mock/unavailable",
  "method": "GET",
  "timeoutMs": 2000,
  "maxRetries": 2,
  "fallbackData": {
    "message": "Cached service response"
  }
}
```

Expected:

```json
{
  "success": true,
  "degraded": true,
  "source": "fallback",
  "attempts": 3,
  "message": "External API failed. Fallback data returned.",
  "data": {
    "message": "Cached service response"
  }
}
```

### Test 5: Timeout with fallback

```json
{
  "url": "http://localhost:5000/api/v1/mock/timeout?delayMs=3000",
  "method": "GET",
  "timeoutMs": 500,
  "maxRetries": 2,
  "fallbackData": {
    "message": "Timeout fallback response"
  }
}
```

Expected:

```text
Three timed-out attempts followed by fallback data.
```

### Test 6: Rate limit

```json
{
  "url": "http://localhost:5000/api/v1/mock/rate-limit",
  "method": "GET",
  "timeoutMs": 2000,
  "maxRetries": 2,
  "fallbackData": {
    "message": "Rate-limit fallback"
  }
}
```

The service should respect the upstream `Retry-After` header.

### Test 7: Failure without fallback

```json
{
  "url": "http://localhost:5000/api/v1/mock/unavailable",
  "method": "GET",
  "timeoutMs": 2000,
  "maxRetries": 1
}
```

Expected:

```text
502 Bad Gateway
```

### Test 8: POST retry without idempotency key

```json
{
  "url": "http://localhost:5000/api/v1/mock/flaky",
  "method": "POST",
  "payload": {
    "message": "Create record"
  },
  "timeoutMs": 2000,
  "maxRetries": 2
}
```

Expected:

```text
422 Unprocessable Entity
```

### Test 9: POST retry with idempotency key

```json
{
  "url": "http://localhost:5000/api/v1/mock/flaky?failures=1&scenarioId=postman-post",
  "method": "POST",
  "payload": {
    "message": "Create record"
  },
  "timeoutMs": 2000,
  "maxRetries": 2,
  "idempotencyKey": "postman-request-0001"
}
```

The request is now eligible for controlled retries.

## Automated Testing

Run:

```bash
cd backend
npm test
```

Expected:

```text
Test Suites: 7 passed
Tests:       all passed
```

Run coverage:

```bash
npm run test:coverage
```

Run lint:

```bash
npm run lint
```

## Log Information

Logs display:

- Request ID
- Attempt number
- Maximum attempts
- Target path
- Timeout value
- Response status
- Request duration
- Retry decision
- Backoff time
- Final success or fallback

Request payloads and secrets are not logged.

## Response Examples

### External API success

```json
{
  "success": true,
  "degraded": false,
  "source": "external-api",
  "attempts": 3,
  "upstreamStatus": 200,
  "data": {
    "message": "Mock external API request succeeded."
  },
  "requestId": "generated-request-id"
}
```

### Fallback response

```json
{
  "success": true,
  "degraded": true,
  "source": "fallback",
  "attempts": 3,
  "message": "External API failed. Fallback data returned.",
  "failure": {
    "code": "UPSTREAM_HTTP_503",
    "message": "External API returned status 503."
  },
  "data": {
    "message": "Cached response"
  },
  "requestId": "generated-request-id"
}
```

## Security

- Only HTTP and HTTPS URLs are accepted.
- URLs containing credentials are rejected.
- Private network requests can be disabled.
- API hostnames can be restricted using an allowlist.
- Request bodies are size-limited.
- Sensitive values are redacted from logs.
- POST and PATCH retries require an idempotency key.
- Internal stack traces are not returned to API consumers.

## Trade-offs

- Retry state for mock scenarios is stored in application memory.
- Backoff occurs within the request lifecycle.
- Fallback data is supplied by the caller rather than a persistent cache.
- Private network access is enabled only for the local mock demonstration.

## Future Improvements

- Add a circuit breaker.
- Add Redis-based distributed retry state.
- Add persistent caching.
- Add OpenTelemetry tracing.
- Add Prometheus metrics.
- Add bulkhead isolation.
- Add retry budgets.
- Add a dead-letter queue for asynchronous operations.