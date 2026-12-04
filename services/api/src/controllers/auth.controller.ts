import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { config } from '../config/index.js';
import { AuthService } from '../services/auth.service.js';
import { CustomError } from '../middlewares/error.middleware.js';

const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  fullName: z.string().min(2, 'Full name is required'),
  accessibilityPreference: z.boolean().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

const updatePreferencesSchema = z.object({
  accessibilityPreference: z.boolean(),
});

export class AuthController {
  public static async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = registerSchema.parse(req.body);
      const result = await AuthService.register(dto);
      res.status(201).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        const err: CustomError = new Error('Input validation failed');
        err.statusCode = 400;
        err.details = error.errors;
        return next(err);
      }
      next(error);
    }
  }

  public static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = loginSchema.parse(req.body);
      const result = await AuthService.login(dto);

      const refreshDays = config.REFRESH_TOKEN_EXPIRES_IN_DAYS || 7;
      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: (config.NODE_ENV === 'production' ? 'strict' : 'lax') as 'strict' | 'lax',
        path: '/',
        maxAge: refreshDays * 24 * 3600 * 1000,
      });

      res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        const err: CustomError = new Error('Invalid email or password format');
        err.statusCode = 400;
        err.details = error.errors;
        return next(err);
      }
      next(error);
    }
  }

  public static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      let rawRefreshToken =
        typeof req.body?.refreshToken === 'string' ? req.body.refreshToken.trim() : undefined;

      if (!rawRefreshToken && req.headers.cookie) {
        const match = req.headers.cookie
          .split(';')
          .map((c) => c.trim())
          .find((c) => c.startsWith('refreshToken='));
        if (match) {
          rawRefreshToken = decodeURIComponent(match.substring('refreshToken='.length));
        }
      }

      if (!rawRefreshToken) {
        const err: CustomError = new Error('Refresh token is required');
        err.statusCode = 400;
        return next(err);
      }

      const result = await AuthService.refresh(rawRefreshToken);

      const refreshDays = config.REFRESH_TOKEN_EXPIRES_IN_DAYS || 7;
      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: (config.NODE_ENV === 'production' ? 'strict' : 'lax') as 'strict' | 'lax',
        path: '/',
        maxAge: refreshDays * 24 * 3600 * 1000,
      });

      res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  public static async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      let rawRefreshToken =
        typeof req.body?.refreshToken === 'string' ? req.body.refreshToken.trim() : undefined;

      if (!rawRefreshToken && req.headers.cookie) {
        const match = req.headers.cookie
          .split(';')
          .map((c) => c.trim())
          .find((c) => c.startsWith('refreshToken='));
        if (match) {
          rawRefreshToken = decodeURIComponent(match.substring('refreshToken='.length));
        }
      }

      if (rawRefreshToken) {
        await AuthService.logout(rawRefreshToken);
      }

      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: (config.NODE_ENV === 'production' ? 'strict' : 'lax') as 'strict' | 'lax',
        path: '/',
      });

      res.status(200).json({
        success: true,
        data: { message: 'Logged out successfully.' },
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  public static async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const profile = req.user?.userId ? await AuthService.getProfile(req.user.userId) : null;
      res.status(200).json({
        success: true,
        data: profile ?? req.user,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  public static async updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = updatePreferencesSchema.parse(req.body);
      const userId = req.user?.userId;
      if (!userId) {
        const err: CustomError = new Error('Authentication required');
        err.statusCode = 401;
        return next(err);
      }
      const updated = await AuthService.updatePreferences(userId, dto.accessibilityPreference);
      res.status(200).json({
        success: true,
        data: updated,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        const err: CustomError = new Error('Invalid user preferences payload');
        err.statusCode = 400;
        err.details = error.errors;
        return next(err);
      }
      next(error);
    }
  }
}
