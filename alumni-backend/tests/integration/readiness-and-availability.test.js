const mongoose = require('mongoose');
const request = require('supertest');
const { connectTestDB, clearTestDB, closeTestDB } = require('../dbHelper');
const app = require('../../src/app');
const Alumni = require('../../src/models/Alumni');
const { seedInstitutions } = require('../../src/seeds/institutions');

describe('Database readiness & directory availability (HTTP 200 vs 503)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    await seedInstitutions();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  test('GET /api/health returns 200 liveness and GET /api/ready returns 200 no-store when MongoDB responds', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.success).toBe(true);

    const readyRes = await request(app).get('/api/ready');
    expect(readyRes.status).toBe(200);
    expect(readyRes.body).toMatchObject({ success: true, status: 'ready' });
    expect(readyRes.headers['cache-control']).toContain('no-store');
  });

  test('GET /api/alumni returns 200 empty array when database is reachable with zero alumni', async () => {
    const res = await request(app).get('/api/alumni');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  test('GET /api/ready returns 503 no-store while GET /api/health stays 200 when ping fails or DB is disconnected', async () => {
    const pingErrSpy = jest
      .spyOn(mongoose.connection.db, 'admin')
      .mockReturnValue({
        command: jest.fn().mockRejectedValue(new Error('Atlas cluster paused'))
      });

    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);

    const readyRes = await request(app).get('/api/ready');
    expect(readyRes.status).toBe(503);
    expect(readyRes.body).toMatchObject({
      success: false,
      status: 'unavailable',
      error: 'Service temporarily unavailable'
    });
    expect(readyRes.headers['cache-control']).toContain('no-store');
    expect(pingErrSpy).toHaveBeenCalled();
  });

  test('GET /api/alumni and GET /api/alumni/search return 503 on database outage', async () => {
    const netErr = new Error('connection 1 to cluster0 closed');
    netErr.name = 'MongoNetworkError';
    jest.spyOn(Alumni, 'find').mockImplementation(() => {
      throw netErr;
    });

    const dirRes = await request(app).get('/api/alumni?q=Shashi&batch=2022');
    expect(dirRes.status).toBe(503);
    expect(dirRes.body).toEqual({
      success: false,
      error: 'Alumni directory is temporarily unavailable. Please try again.'
    });
    expect(dirRes.headers['cache-control']).toContain('no-store');

    const searchRes = await request(app).get('/api/alumni/search?q=Civil');
    expect(searchRes.status).toBe(503);
    expect(searchRes.body.error).toBe(
      'Alumni directory is temporarily unavailable. Please try again.'
    );
  });
});
