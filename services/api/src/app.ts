import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { requestLogger } from './middlewares/logger.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { gzipCompressionMiddleware } from './middlewares/compression.middleware.js';
import { apiRouter } from './routes/index.js';
import { getHealthStatus } from './controllers/health.controller.js';
import { config } from './config/index.js';

export function createApp(): express.Application {
  const app = express();

  // In production (Render/PaaS reverse proxy topology), trust exactly 1 immediate proxy hop.
  // This ensures req.ip resolves to the true client IP for rate limiting while rejecting
  // multi-hop header spoofing from untrusted upstream clients.
  if (config.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  // Security & Request Parsing Middleware
  app.use(helmet());
  app.use(
    cors({
      origin: config.ALLOWED_ORIGINS.split(','),
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(gzipCompressionMiddleware);
  app.use(requestLogger);

  // Root Health Endpoint
  app.get('/health', getHealthStatus);

  // Versioned API Routes (/api/v1)
  app.use(config.API_PREFIX, apiRouter);

  // 404 Handler
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'The requested API endpoint does not exist.',
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
