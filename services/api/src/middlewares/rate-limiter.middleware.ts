import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';
import { AuthErrorCode } from '@campusnav/shared';

const isDev = config.NODE_ENV === 'development';

/**
 * Creates standardized JSON payload for HTTP 429 Too Many Requests responses.
 */
function createRateLimitPayload(customMessage?: string) {
  return {
    success: false,
    error: {
      code: AuthErrorCode.TOO_MANY_REQUESTS,
      message: customMessage || 'Too many authentication requests. Please try again later.',
    },
    timestamp: new Date().toISOString(),
  };
}

/**
 * Rate limiter for Interactive Login requests (POST /auth/login).
 * Protects against credential stuffing and brute-force password guessing.
 *
 * Production default: 10 requests / 15m (or RATE_LIMIT_LOGIN_MAX_REQUESTS).
 * Development default: 100 requests / 15m (prevents local dev/testing lockout).
 */
export const loginRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_LOGIN_MAX_REQUESTS ?? (isDev ? 100 : config.RATE_LIMIT_MAX_REQUESTS),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: createRateLimitPayload('Too many login attempts. Please try again later.'),
});

/**
 * Rate limiter for Account Registration (POST /auth/register).
 * Protects against registration spam and automated bot sign-ups.
 *
 * Production default: 10 requests / 15m (or RATE_LIMIT_REGISTER_MAX_REQUESTS).
 * Development default: 50 requests / 15m.
 */
export const registerRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_REGISTER_MAX_REQUESTS ?? (isDev ? 50 : 10),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: createRateLimitPayload('Too many registration attempts. Please try again later.'),
});

/**
 * Rate limiter for Refresh Token operations (POST /auth/refresh).
 * Protects against replay and token flooding while ensuring legitimate client background
 * token rotation NEVER starves or shares the interactive login/register rate limit bucket.
 *
 * Production default: 60 requests / 15m (or RATE_LIMIT_REFRESH_MAX_REQUESTS).
 * Development default: 300 requests / 15m.
 */
export const refreshRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_REFRESH_MAX_REQUESTS ?? (isDev ? 300 : 60),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: createRateLimitPayload('Too many token refresh requests. Please try again later.'),
});

/**
 * General auth rate limiter for email verification links and status checks.
 * Retained for backwards compatibility across existing routes and tests.
 */
export const authRateLimiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: isDev ? 100 : config.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: createRateLimitPayload(),
});
