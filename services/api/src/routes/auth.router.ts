import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import {
  loginRateLimiter,
  registerRateLimiter,
  refreshRateLimiter,
} from '../middlewares/rate-limiter.middleware.js';

export const authRouter: Router = Router();

authRouter.post('/register', registerRateLimiter, AuthController.register);
authRouter.post('/login', loginRateLimiter, AuthController.login);
authRouter.post('/refresh', refreshRateLimiter, AuthController.refresh);
authRouter.post('/logout', authenticate, AuthController.logout);
authRouter.get('/me', authenticate, AuthController.me);
authRouter.patch('/me', authenticate, AuthController.updateMe);
