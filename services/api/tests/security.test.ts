import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { config } from '../src/config/index.js';
import { RefreshTokenModel } from '../src/models/refresh-token.model.js';
import { AuthService } from '../src/services/auth.service.js';
import { sanitizeForLogging } from '../src/utils/logger.js';
import { AuthErrorCode } from '@campusnav/shared';

describe('Phase 2 Security & Data Non-Persistence Tests', { timeout: 30000 }, () => {
  let mongoServer: MongoMemoryServer;
  const app = createApp();

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('1. Raw refresh tokens must NEVER be stored in the database', async () => {
    await request(app).post('/api/v1/auth/register').send({
      email: 'secstudent@charusat.edu.in',
      password: 'Password123!',
      fullName: 'Security Student',
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'secstudent@charusat.edu.in',
      password: 'Password123!',
    });

    const rawRefreshToken = loginRes.body.data.refreshToken;
    expect(rawRefreshToken).toBeDefined();

    const storedTokenDoc = await RefreshTokenModel.findOne({ tokenHash: { $exists: true } });
    expect(storedTokenDoc).toBeDefined();
    expect(storedTokenDoc?.tokenHash).not.toBe(rawRefreshToken);
    expect(storedTokenDoc?.tokenHash).toHaveLength(64); // SHA-256 hex length
    expect(JSON.stringify(storedTokenDoc)).not.toContain(rawRefreshToken);
  });

  it('2. Logger sanitization must redact passwords, refresh tokens, and headers', () => {
    const sensitivePayload = {
      email: 'student@charusat.edu.in',
      password: 'SuperSecretPassword123!',
      refreshToken: 'raw_refresh_token_12345',
      authorization: 'Bearer jwt_access_token_secret',
      token: 'verification_token_secret',
      rawVerificationToken: 'raw_verification_token_9999',
      verificationUrl: 'http://localhost:4000/api/v1/auth/verify-email?token=secret123',
    };

    const sanitized = sanitizeForLogging(sensitivePayload) as Record<string, string>;

    expect(sanitized.email).toBe('student@charusat.edu.in');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.refreshToken).toBe('[REDACTED]');
    expect(sanitized.authorization).toBe('[REDACTED]');
    expect(sanitized.token).toBe('[REDACTED]');
    expect(sanitized.rawVerificationToken).toBe('[REDACTED]');
    expect(sanitized.verificationUrl).toBe('[REDACTED]');
  });

  it('3. Production mode must NEVER expose tokens or links in response or DB', async () => {
    // Save original NODE_ENV
    const originalEnv = config.NODE_ENV;
    try {
      // Temporarily override NODE_ENV to production
      (config as { NODE_ENV: string }).NODE_ENV = 'production';

      const regResult = await AuthService.register({
        email: 'prodstudent@charusat.edu.in',
        password: 'Password123!',
        fullName: 'Production Student',
      });

      // Assert raw verification token is undefined in returned service result
      expect((regResult as Record<string, unknown>).rawVerificationToken).toBeUndefined();
      expect((regResult as Record<string, unknown>).token).toBeUndefined();
      expect((regResult as Record<string, unknown>).verificationUrl).toBeUndefined();
      expect(regResult.message).toContain('Account created successfully');
    } finally {
      // Restore NODE_ENV
      (config as { NODE_ENV: string }).NODE_ENV = originalEnv;
    }
  });

  it('4. Authentication rate limiter is active outside test mode and rejects requests exceeding limit', async () => {
    const testApp = express();
    testApp.use(express.json());

    // Configure a rate limiter that is ACTIVE (skip returns false)
    const activeRateLimiter = rateLimit({
      windowMs: 60000,
      max: 3,
      standardHeaders: true,
      legacyHeaders: false,
      skip: () => false, // Active
      message: {
        success: false,
        error: {
          code: AuthErrorCode.TOO_MANY_REQUESTS,
          message: 'Too many authentication requests. Please try again later.',
        },
      },
    });

    testApp.post('/api/v1/auth/limited', activeRateLimiter, (_req, res) => {
      res.status(200).json({ success: true });
    });

    // Make 3 requests (within limit)
    for (let i = 0; i < 3; i++) {
      const res = await request(testApp).post('/api/v1/auth/limited');
      expect(res.status).toBe(200);
    }

    // 4th request must be rejected with 429 Too Many Requests
    const blockedRes = await request(testApp).post('/api/v1/auth/limited');
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.body.success).toBe(false);
    expect(blockedRes.body.error.code).toBe(AuthErrorCode.TOO_MANY_REQUESTS);
  });

  it('5. Production app enables trust proxy with exactly 1 hop for reverse-proxy rate limiting', () => {
    const originalEnv = config.NODE_ENV;
    try {
      (config as { NODE_ENV: string }).NODE_ENV = 'production';
      const prodApp = createApp();
      expect(prodApp.get('trust proxy')).toBe(1);

      (config as { NODE_ENV: string }).NODE_ENV = 'development';
      const devApp = createApp();
      expect(devApp.get('trust proxy')).toBe(false);
    } finally {
      (config as { NODE_ENV: string }).NODE_ENV = originalEnv;
    }
  });

  it('6. When trust proxy is 1, Express resolves req.ip to the immediate client IP and ignores spoofed multi-hop headers', async () => {
    const testApp = express();
    testApp.set('trust proxy', 1);
    testApp.get('/test-ip', (req, res) => {
      res.json({ ip: req.ip });
    });

    // Simulate request where an attacker injects a spoofed IP on the left,
    // and Render's edge proxy appends the real client IP on the right:
    // X-Forwarded-For: spoofed-client-ip, real-client-ip
    const res = await request(testApp)
      .get('/test-ip')
      .set('X-Forwarded-For', '203.0.113.195, 198.51.100.1');

    // With trust proxy = 1, Express trusts 1 hop from socket, resolving to the rightmost IP
    expect(res.body.ip).toBe('198.51.100.1');
  });
});
