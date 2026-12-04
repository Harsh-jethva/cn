import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config/index.js';
import { DecodedAccessToken, UserRole } from '@campusnav/shared';

export interface TokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
}

/**
 * Signs a short-lived JWT access token using config.JWT_SECRET and config.JWT_EXPIRES_IN (default 15m).
 */
export function signAccessToken(payload: TokenPayload): string {
  const options: SignOptions = {
    expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  };
  return jwt.sign(payload, config.JWT_SECRET, options);
}

/**
 * Verifies a JWT access token signature and returns the decoded payload.
 * Throws JsonWebTokenError or TokenExpiredError if invalid.
 */
export function verifyAccessToken(token: string): DecodedAccessToken {
  return jwt.verify(token, config.JWT_SECRET) as DecodedAccessToken;
}
