# AI Prompts and Development Record

This file records the prompts used during the API Timeout Resilience coding challenge and summarises how AI assistance was applied.

## Prompt 1: Original Task

> Task Title - API Timeout Issue
>
> Debug intermittent API failures and improve resilience. The service should call an external API, but it currently fails unpredictably due to transient errors such as timeouts, rate limits, or temporary unavailability.
>
> The repository should let users reproduce the flaky behavior, inspect logs, and improve the client so it handles failures more gracefully.
>
> Input: API URL, request payload, timeout value, retry count, and optional fallback data.
>
> Output: successful API response, retry logs for transient failures, or a fallback/error message when the request ultimately fails.
>
> The API may return 500, 503, 429, or timeout intermittently. A resilient client should retry with backoff for transient errors, stop after a maximum number of attempts, and optionally show cached or fallback data instead of crashing.

### AI assistance

The task was analysed as a backend-focused resilience challenge. A frontend was excluded because the requirements allow retry attempts, backoff and failures to be visible through console logs.

## Prompt 2: Scope Clarification

> Explain briefly what exactly we have to build. Can this be handled using backend only with automated tests and Postman?

### AI assistance

The solution was scoped to:

- Express backend
- Resilient external API client
- Reproducible mock API
- Timeout handling
- Retry policy
- Exponential backoff and jitter
- Fallback response
- Structured logs
- Automated tests
- Postman verification

## Prompt 3: Production-Grade Design

> Handle the task using production-grade methods and system design fundamentals.

### AI assistance

The project was separated into:

```text
Route
→ Validation
→ Controller
→ Service
→ Policy
→ External API Client