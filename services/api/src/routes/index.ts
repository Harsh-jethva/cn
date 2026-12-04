import { Router } from 'express';
import { healthRouter } from './health.router.js';
import { authRouter } from './auth.router.js';
import { navigationRouter } from './navigation.router.js';
import { adminRouter } from './admin.router.js';
import { eventRouter } from './event.router.js';
import { directoryRouter } from './directory.router.js';

export const apiRouter: Router = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/navigation', navigationRouter);
apiRouter.use('/events', eventRouter);
apiRouter.use('/directory', directoryRouter);
apiRouter.use('/admin', adminRouter);
