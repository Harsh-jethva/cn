import mongoose from 'mongoose';
import { config } from './index.js';
import { logger } from '../utils/logger.js';

export async function connectDatabase(uri?: string): Promise<typeof mongoose> {
  const targetUri = uri || config.MONGO_URI;
  try {
    const conn = await mongoose.connect(targetUri);
    logger.info(
      `MongoDB Connected successfully to: ${targetUri.replace(/\/\/.*@/, '//<credentials>@')}`,
    );
    return conn;
  } catch (error) {
    logger.error('MongoDB Connection Error:', error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  logger.info('MongoDB Disconnected.');
}
