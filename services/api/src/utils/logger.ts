function sanitizeString(str: string): string {
  return str
    .replace(/(latitude|lat)\s*=\s*[-+]?[0-9]*\.?[0-9]+/gi, '$1=[REDACTED]')
    .replace(/(longitude|lon|lng)\s*=\s*[-+]?[0-9]*\.?[0-9]+/gi, '$1=[REDACTED]');
}

/**
 * Redacts sensitive fields from objects before logging.
 */
export function sanitizeForLogging(data: unknown): unknown {
  if (typeof data === 'string') {
    return sanitizeString(data);
  }

  if (!data || typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForLogging(item));
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    const lowerKey = key.toLowerCase();
    if (
      lowerKey.includes('password') ||
      lowerKey.includes('secret') ||
      lowerKey.includes('authorization') ||
      lowerKey.includes('token') ||
      lowerKey.includes('code') ||
      lowerKey.includes('otp') ||
      lowerKey.includes('url') ||
      lowerKey.includes('link') ||
      lowerKey.includes('latitude') ||
      lowerKey.includes('longitude') ||
      lowerKey === 'lat' ||
      lowerKey === 'lon' ||
      lowerKey === 'lng' ||
      lowerKey.includes('coordinates') ||
      lowerKey.includes('coords') ||
      lowerKey.includes('gps') ||
      lowerKey.includes('accuracymeters')
    ) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeForLogging(value);
    } else if (typeof value === 'string') {
      sanitized[key] = sanitizeString(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export const logger = {
  info: (message: string, ...meta: unknown[]) => {
    const cleanMessage = sanitizeString(message);
    const cleanMeta = meta.map((m) => sanitizeForLogging(m));
    console.info(`[INFO] ${new Date().toISOString()} - ${cleanMessage}`, ...cleanMeta);
  },
  warn: (message: string, ...meta: unknown[]) => {
    const cleanMessage = sanitizeString(message);
    const cleanMeta = meta.map((m) => sanitizeForLogging(m));
    console.warn(`[WARN] ${new Date().toISOString()} - ${cleanMessage}`, ...cleanMeta);
  },
  error: (message: string, ...meta: unknown[]) => {
    const cleanMessage = sanitizeString(message);
    const cleanMeta = meta.map((m) => sanitizeForLogging(m));
    console.error(`[ERROR] ${new Date().toISOString()} - ${cleanMessage}`, ...cleanMeta);
  },
};
