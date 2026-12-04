import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { gzipCompressionMiddleware } from '../src/middlewares/compression.middleware.js';

describe('API Server Smoke Tests', () => {
  const app = createApp();

  it('should return 404 for non-existent route', async () => {
    const res = await request(app).get('/api/v1/invalid-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('should have security headers attached via helmet', async () => {
    const res = await request(app).get('/health');
    expect(res.headers).toHaveProperty('x-dns-prefetch-control');
    expect(res.headers).toHaveProperty('x-content-type-options');
  });

  it('should gzip large JSON responses when Accept-Encoding includes gzip and skip small payloads', async () => {
    const testApp = express();
    testApp.use(gzipCompressionMiddleware);
    testApp.get('/small', (_req, res) => {
      res.json({ ok: true });
    });
    testApp.get('/large', (_req, res) => {
      res.json({ items: Array.from({ length: 150 }, (_, i) => ({ id: i, label: 'CHARUSAT' })) });
    });

    const smallRes = await request(testApp).get('/small').set('Accept-Encoding', 'gzip');
    expect(smallRes.status).toBe(200);
    expect(smallRes.headers['content-encoding']).toBeUndefined();

    const largeRes = await request(testApp).get('/large').set('Accept-Encoding', 'gzip');
    expect(largeRes.status).toBe(200);
    expect(largeRes.headers['content-encoding']).toBe('gzip');
    expect(largeRes.headers['vary']).toBe('Accept-Encoding');
    expect(largeRes.body.items).toHaveLength(150);
  });
});
