import morgan from 'morgan';
import { logger } from '../utils/logger.js';

export const requestLogger = morgan('dev', {
  stream: {
    write: (message: string) => logger.info(message.trim()),
  },
});
