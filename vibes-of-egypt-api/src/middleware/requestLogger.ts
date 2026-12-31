import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger';

const SAFE_REQUEST_ID_RE = /^[a-zA-Z0-9._-]{8,64}$/;

/**
 * Strips query strings from logged URLs so tokens, emails, or search PII
 * never leak into structured access logs.
 */
function sanitizeRequestPath(rawUrl: string): string {
  const qIndex = rawUrl.indexOf('?');
  return qIndex === -1 ? rawUrl : rawUrl.slice(0, qIndex);
}

/**
 * Assigns a correlation `X-Request-Id` header and emits a PII-safe structured
 * JSON access log record when each HTTP response completes.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.headers['x-request-id'];
  const requestId =
    typeof incomingId === 'string' && SAFE_REQUEST_ID_RE.test(incomingId.trim())
      ? incomingId.trim()
      : randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const statusCode = res.statusCode;
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';

    logger[level]('http_request', {
      requestId,
      method: req.method,
      path: sanitizeRequestPath(req.originalUrl || req.url),
      statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
      cacheControl: res.getHeader('Cache-Control') ?? undefined,
    });
  });

  next();
}
