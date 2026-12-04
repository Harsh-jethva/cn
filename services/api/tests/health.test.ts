import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('API Health Endpoint Tests', () => {
  const app = createApp();

  it('GET /health should return 200 OK with UP status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
    expect(res.body.data.service).toBe('CampusNav API');
    expect(res.body.data.targetCampus).toBe('CHARUSAT');
  });

  it('GET /api/v1/health should return 200 OK via versioned router', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
  });
});
