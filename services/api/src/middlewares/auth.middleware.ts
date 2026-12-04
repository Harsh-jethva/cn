import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../utils/jwt.utils.js';
import { UserRole, AuthErrorCode, UserPermission, hasPermission } from '@campusnav/shared';

import { CustomError } from './error.middleware.js';

// Extend Express Request interface to carry decoded user payload
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/**
 * Authentication Middleware: Verifies Bearer JWT access token from Authorization header.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err: CustomError = new Error('Authentication required. Missing Bearer token.');
    err.statusCode = 401;
    err.code = AuthErrorCode.UNAUTHORIZED;
    return next(err);
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    const err: CustomError = new Error('Authentication required. Invalid token format.');
    err.statusCode = 401;
    err.code = AuthErrorCode.UNAUTHORIZED;
    return next(err);
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      isEmailVerified: decoded.isEmailVerified,
    };
    next();
  } catch (error: unknown) {
    const err: CustomError = new Error('Invalid or expired access token.');
    err.statusCode = 401;
    err.code =
      (error as { name?: string }).name === 'TokenExpiredError'
        ? AuthErrorCode.TOKEN_EXPIRED
        : AuthErrorCode.UNAUTHORIZED;
    next(err);
  }
}

/**
 * Optional Authentication Middleware: If Bearer token is provided, decodes user payload; otherwise continues as guest.
 */
export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return next();
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      isEmailVerified: decoded.isEmailVerified,
    };
  } catch {
    // If token invalid/expired, continue as unauthenticated guest
  }

  next();
}

/**
 * Role-based Authorization Guard Middleware.
 */
export function requireRole(allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      const err: CustomError = new Error('Authentication required.');
      err.statusCode = 401;
      err.code = AuthErrorCode.UNAUTHORIZED;
      return next(err);
    }

    if (!allowedRoles.includes(req.user.role)) {
      const err: CustomError = new Error('You do not have permission to perform this action.');
      err.statusCode = 403;
      err.code = AuthErrorCode.FORBIDDEN;
      return next(err);
    }

    next();
  };
}

/**
 * Capability-based Permission Guard Middleware.
 */
export function requirePermission(permission: UserPermission) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      const err: CustomError = new Error('Authentication required.');
      err.statusCode = 401;
      err.code = AuthErrorCode.UNAUTHORIZED;
      return next(err);
    }

    if (!hasPermission(req.user.role, permission)) {
      const err: CustomError = new Error(`Permission denied. Missing capability: ${permission}`);
      err.statusCode = 403;
      err.code = AuthErrorCode.FORBIDDEN;
      return next(err);
    }

    next();
  };
}
