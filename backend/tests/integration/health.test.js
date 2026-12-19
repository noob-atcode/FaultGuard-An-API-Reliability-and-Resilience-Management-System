process.env.NODE_ENV = 'test';

const request = require('supertest');
const { app } = require('../../src/app');

describe('GET /api/v1/health', () => {
  it('returns a healthy response', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.requestId).toBeDefined();
  });
});