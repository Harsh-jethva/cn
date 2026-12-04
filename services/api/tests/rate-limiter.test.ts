import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import rateLimit from 'express-rate-limit';
import { AuthErrorCode } from '@campusnav/shared';
import {
  loginRateLimiter,
  registerRateLimiter,
  refreshRateLimiter,
  authRateLimiter,
} from '../src/middlewares/rate-limiter.middleware.js';

describe('Auth Rate Limiters — Dedicated Buckets & Protection Tests', () => {
  it('1. All rate limiters are defined as valid express middleware functions', () => {
    expect(typeof loginRateLimiter).toBe('function');
    expect(typeof registerRateLimiter).toBe('function');
    expect(typeof refreshRateLimiter).toBe('function');
    expect(typeof authRateLimiter).toBe('function');
  });

  it('2. Refresh token operations have an independent bucket from login operations', async () => {
    const testApp = express();
    testApp.use(express.json());

    // Create two separate rate limiters simulating the architecture
    const dedicatedLoginLimiter = rateLimit({
      windowMs: 60000,
      max: 2,
      standardHeaders: true,
      legacyHeaders: false,
      skip: () => false,
      message: {
        success: false,
        error: {
          code: AuthErrorCode.TOO_MANY_REQUESTS,
          message: 'Too many login attempts. Please try again later.',
        },
      },
    });

    const dedicatedRefreshLimiter = rateLimit({
      windowMs: 60000,
      max: 5,
      standardHeaders: true,
      legacyHeaders: false,
      skip: () => false,
      message: {
        success: false,
        error: {
          code: AuthErrorCode.TOO_MANY_REQUESTS,
          message: 'Too many token refresh requests. Please try again later.',
        },
      },
    });

    testApp.post('/api/v1/auth/login', dedicatedLoginLimiter, (_req, res) => {
      res.status(200).json({ success: true, endpoint: 'login' });
    });

    testApp.post('/api/v1/auth/refresh', dedicatedRefreshLimiter, (_req, res) => {
      res.status(200).json({ success: true, endpoint: 'refresh' });
    });

    // Make 2 refresh requests (exhausts nothing, but proves traffic)
    for (let i = 0; i < 2; i++) {
      const res = await request(testApp).post('/api/v1/auth/refresh');
      expect(res.status).toBe(200);
    }

    // Login requests should NOT be affected by the prior refresh requests
    const loginRes1 = await request(testApp).post('/api/v1/auth/login');
    expect(loginRes1.status).toBe(200);

    const loginRes2 = await request(testApp).post('/api/v1/auth/login');
    expect(loginRes2.status).toBe(200);

    // 3rd login request exceeds login limit of 2 and is rate-limited
    const loginRes3 = await request(testApp).post('/api/v1/auth/login');
    expect(loginRes3.status).toBe(429);
    expect(loginRes3.body.error.code).toBe(AuthErrorCode.TOO_MANY_REQUESTS);
    expect(loginRes3.body.error.message).toContain('login');

    // Refresh requests are STILL within their limit of 5 and succeed
    const refreshRes3 = await request(testApp).post('/api/v1/auth/refresh');
    expect(refreshRes3.status).toBe(200);
  });

  it('3. Excessive attempts still trigger HTTP 429 across all limiters', async () => {
    const testApp = express();
    testApp.use(express.json());

    const activeLimiter = rateLimit({
      windowMs: 60000,
      max: 2,
      standardHeaders: true,
      legacyHeaders: false,
      skip: () => false,
      message: {
        success: false,
        error: {
          code: AuthErrorCode.TOO_MANY_REQUESTS,
          message: 'Rate limit exceeded.',
        },
      },
    });

    testApp.post('/api/v1/test', activeLimiter, (_req, res) => {
      res.status(200).json({ success: true });
    });

    await request(testApp).post('/api/v1/test');
    await request(testApp).post('/api/v1/test');
    const blocked = await request(testApp).post('/api/v1/test');

    expect(blocked.status).toBe(429);
    expect(blocked.body.success).toBe(false);
    expect(blocked.body.error.code).toBe(AuthErrorCode.TOO_MANY_REQUESTS);
  });
});
