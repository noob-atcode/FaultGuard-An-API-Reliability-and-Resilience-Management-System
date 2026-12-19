process.env.NODE_ENV = 'test';
process.env.ALLOW_PRIVATE_NETWORKS = 'true';
process.env.BASE_BACKOFF_MS = '5';
process.env.MAX_BACKOFF_MS = '20';

const request = require('supertest');
const { app } = require('../../src/app');

let server;
let baseUrl;

beforeAll((done) => {
  server = app.listen(0, '127.0.0.1', () => {
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
    done();
  });
});

afterAll((done) => {
  server.close(done);
});

beforeEach(async () => {
  await request(server).post('/api/v1/mock/reset');
});

describe('POST /api/v1/resilient-request', () => {
  it('returns an immediate successful response', async () => {
    const response = await request(server)
      .post('/api/v1/resilient-request')
      .send({
        url: `${baseUrl}/api/v1/mock/success`,
        method: 'GET',
        timeoutMs: 1000,
        maxRetries: 2,
      });

    expect(response.status).toBe(200);
    expect(response.body.source).toBe('external-api');
    expect(response.body.attempts).toBe(1);
  });

  it('retries flaky failures and eventually succeeds', async () => {
    const response = await request(server)
      .post('/api/v1/resilient-request')
      .send({
        url:
          `${baseUrl}/api/v1/mock/flaky` +
          '?failures=2&scenarioId=resilience-test',
        method: 'GET',
        timeoutMs: 1000,
        maxRetries: 2,
      });

    expect(response.status).toBe(200);
    expect(response.body.source).toBe('external-api');
    expect(response.body.attempts).toBe(3);
  });

  it('returns fallback data after retries fail', async () => {
    const fallbackData = {
      message: 'Cached fallback response',
    };

    const response = await request(server)
      .post('/api/v1/resilient-request')
      .send({
        url: `${baseUrl}/api/v1/mock/unavailable`,
        method: 'GET',
        timeoutMs: 1000,
        maxRetries: 1,
        fallbackData,
      });

    expect(response.status).toBe(200);
    expect(response.body.degraded).toBe(true);
    expect(response.body.source).toBe('fallback');
    expect(response.body.data).toEqual(fallbackData);
    expect(response.body.attempts).toBe(2);
  });

  it('rejects invalid input', async () => {
    const response = await request(server)
      .post('/api/v1/resilient-request')
      .send({
        url: 'invalid-url',
        timeoutMs: 10,
        maxRetries: 100,
      });

    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);
  });
});