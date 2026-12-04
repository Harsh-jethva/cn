import zlib from 'node:zlib';
import { Request, Response, NextFunction } from 'express';

const MIN_COMPRESS_BYTES = 1024;

function isCompressibleContentType(contentType: number | string | string[] | undefined): boolean {
  if (!contentType) return true;
  const value = Array.isArray(contentType) ? contentType.join(',') : String(contentType);
  return /json|text|javascript|xml|svg/i.test(value);
}

/**
 * Lightweight built-in gzip response compression middleware for large JSON/text responses
 * (e.g., `/navigation/features`, `/navigation/routes`, `/directory`).
 */
export function gzipCompressionMiddleware(req: Request, res: Response, next: NextFunction): void {
  const acceptEncodingHeader = req.headers['accept-encoding'];
  const acceptEncoding = Array.isArray(acceptEncodingHeader)
    ? acceptEncodingHeader.join(',')
    : acceptEncodingHeader || '';

  if (req.method === 'HEAD' || req.headers['x-no-compression'] || !/\bgzip\b/i.test(acceptEncoding)) {
    return next();
  }

  const originalSend = res.send.bind(res);
  let compressedAlready = false;

  res.send = ((body?: unknown): Response => {
    if (
      compressedAlready ||
      res.headersSent ||
      res.statusCode === 204 ||
      res.statusCode === 304 ||
      res.getHeader('Content-Encoding') ||
      (typeof body !== 'string' && !Buffer.isBuffer(body))
    ) {
      return originalSend(body);
    }

    const buffer = typeof body === 'string' ? Buffer.from(body, 'utf8') : body;
    if (
      buffer.length < MIN_COMPRESS_BYTES ||
      !isCompressibleContentType(res.getHeader('Content-Type'))
    ) {
      return originalSend(body);
    }

    compressedAlready = true;
    const gzipped = zlib.gzipSync(buffer);
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Content-Encoding', 'gzip');
    res.removeHeader('Content-Length');
    return originalSend(gzipped);
  }) as Response['send'];

  next();
}
