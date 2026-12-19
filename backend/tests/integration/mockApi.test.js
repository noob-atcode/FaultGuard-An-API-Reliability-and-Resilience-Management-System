process.env.NODE_ENV = 'test';

const request = require('supertest');
const { app } = require('../../src/app');

describe('Mock external API', () => {
  beforeEach(async () => {
    await request(app).post('/api/v1/mock/reset');
  });

  it('returns success', async () => {
    const response = await request(app).get(
      '/api/v1/mock/success',
    );

    expect(response.status).toBe(200);
    expect(response.body.scenario).toBe('success');
  });

  it('reproduces a service unavailable response', async () => {
    const response = await request(app).get(
      '/api/v1/mock/unavailable',
    );

    expect(response.status).toBe(503);
  });

  it('fails twice and then succeeds', async () => {
    const url =
      '/api/v1/mock/flaky?failures=2&scenarioId=test';

    expect((await request(app).get(url)).status).toBe(503);
    expect((await request(app).get(url)).status).toBe(503);
    expect((await request(app).get(url)).status).toBe(200);
  });
});