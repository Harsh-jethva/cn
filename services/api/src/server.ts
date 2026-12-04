import { Server } from 'http';
import { createApp } from './app.js';
import { config } from './config/index.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { seedInitialDatabaseIfEmpty } from './config/seed.js';
import { logger } from './utils/logger.js';

/**
 * Initializes database connection and starts HTTP server listener.
 * Guarantees MongoDB connection is established BEFORE HTTP server begins accepting requests.
 */
export async function startServer(
  port: number = config.PORT,
  host: string = config.HOST,
  mongoUri?: string,
): Promise<Server> {
  try {
    // 1. Establish database connection BEFORE accepting HTTP requests
    await connectDatabase(mongoUri);

    // 2. Warn if NODE_ENV is unset, and seed dev fixtures only when explicitly opted in
    if (!process.env.NODE_ENV) {
      logger.warn(
        '[Startup] NODE_ENV is unset; defaulting to "development". Set NODE_ENV explicitly in staging/production.',
      );
    }
    if (config.NODE_ENV === 'development' && config.SEED_DEV_FIXTURES) {
      await seedInitialDatabaseIfEmpty();
    }

    // 3. Create Express application instance
    const app = createApp();

    // 3. Start HTTP server listener
    const server: Server = app.listen(port, host, () => {
      logger.info(`CampusNav API Server running at http://${host}:${port}`);
      logger.info(`Health check available at http://${host}:${port}/health`);
      logger.info(`API v1 base path: http://${host}:${port}${config.API_PREFIX}`);
    });

    const handleGracefulShutdown = (signal: string) => {
      logger.info(`${signal} signal received. Closing HTTP server gracefully...`);
      server.close(async (err) => {
        if (err) {
          logger.error('Error during HTTP server shutdown:', err);
        } else {
          logger.info('HTTP server closed.');
        }
        try {
          await disconnectDatabase();
        } catch (dbErr) {
          logger.error('Error disconnecting database during shutdown:', dbErr);
        }
        process.exit(0);
      });
    };

    process.once('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
    process.once('SIGINT', () => handleGracefulShutdown('SIGINT'));

    return server;
  } catch (error) {
    logger.error('Failed to start server due to database connection error:', error);
    process.exit(1);
  }
}

// Automatically start server when executed directly via Node or tsx
const isDirectRun =
  process.argv[1]?.endsWith('server.js') ||
  process.argv[1]?.endsWith('server.ts') ||
  process.argv[1]?.includes('server');

if (isDirectRun) {
  startServer().catch(() => process.exit(1));
}
