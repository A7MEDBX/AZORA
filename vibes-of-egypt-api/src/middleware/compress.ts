import { brotliCompress, constants as zlibConstants, gzip } from 'node:zlib';
import type { NextFunction, Request, Response } from 'express';

const MIN_COMPRESS_BYTES = 1024;

/**
 * Parses an RFC 7231 Accept-Encoding header and returns the quality weight (0..1)
 * for a given encoding token, respecting explicit `q=0` rejections (e.g. `br;q=0`).
 */
export function getEncodingQuality(acceptEncoding: string, target: 'br' | 'gzip'): number {
  if (!acceptEncoding) return 0;
  const entries = acceptEncoding.split(',');
  let matchedQuality: number | null = null;

  for (const rawEntry of entries) {
    const parts = rawEntry
      .trim()
      .toLowerCase()
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean);

    if (parts.length === 0) continue;
    const token = parts[0];
    if (token !== target) continue;

    let q = 1;
    for (let i = 1; i < parts.length; i += 1) {
      const match = /^q=([01](?:\.\d+)?|\.\d+)$/.exec(parts[i]);
      if (match) {
        q = Number.parseFloat(match[1]);
      }
    }
    matchedQuality = Number.isFinite(q) ? Math.max(0, Math.min(1, q)) : 0;
  }

  return matchedQuality ?? 0;
}

/**
 * Zero-dependency Brotli / Gzip response compression middleware for JSON & text payloads.
 * Dramatically reduces payload transfer size (~75-80% smaller catalog JSON responses).
 */
export function compressResponse(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'HEAD') {
    next();
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const brQuality = getEncodingQuality(acceptEncoding, 'br');
  const gzipQuality = getEncodingQuality(acceptEncoding, 'gzip');
  const supportsBr = brQuality > 0;
  const supportsGzip = gzipQuality > 0;

  if (!supportsBr && !supportsGzip) {
    next();
    return;
  }

  const preferredEncoding: 'br' | 'gzip' =
    supportsBr && (!supportsGzip || brQuality >= gzipQuality) ? 'br' : 'gzip';

  const originalSend = res.send.bind(res);

  res.send = function compressedSend(body?: unknown): Response {
    // Restore immediately so recursive calls don't re-enter
    res.send = originalSend;

    if (
      res.writableEnded ||
      res.headersSent ||
      res.statusCode === 204 ||
      res.statusCode === 304 ||
      res.getHeader('Content-Encoding')
    ) {
      return originalSend(body);
    }

    let rawBuffer: Buffer | null = null;
    if (typeof body === 'string') {
      rawBuffer = Buffer.from(body, 'utf8');
    } else if (Buffer.isBuffer(body)) {
      rawBuffer = body;
    }

    if (!rawBuffer || rawBuffer.length < MIN_COMPRESS_BYTES) {
      return originalSend(body);
    }

    const contentType = String(res.getHeader('Content-Type') || '');
    const isCompressible =
      !contentType ||
      /json|text\/|javascript|xml|svg/i.test(contentType);

    if (!isCompressible) {
      return originalSend(body);
    }

    res.vary('Accept-Encoding');

    const onCompressed = (encoding: 'br' | 'gzip') => (err: Error | null, compressed: Buffer) => {
      if (res.writableEnded || res.headersSent) {
        return;
      }
      if (err || !compressed || compressed.length >= rawBuffer!.length) {
        originalSend(rawBuffer);
        return;
      }
      res.setHeader('Content-Encoding', encoding);
      res.setHeader('Content-Length', String(compressed.length));
      // Remove weak/strong ETag mismatch only if not already set; Express handles ETag on send
      originalSend(compressed);
    };

    if (preferredEncoding === 'br') {
      brotliCompress(
        rawBuffer,
        { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } },
        onCompressed('br')
      );
    } else {
      gzip(rawBuffer, { level: 6 }, onCompressed('gzip'));
    }

    return res;
  } as Response['send'];

  next();
}
