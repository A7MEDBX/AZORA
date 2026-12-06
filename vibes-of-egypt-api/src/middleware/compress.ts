import { brotliCompress, constants as zlibConstants, gzip } from 'node:zlib';
import type { NextFunction, Request, Response } from 'express';

const MIN_COMPRESS_BYTES = 1024;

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
  const supportsBr = /\bbr\b/i.test(acceptEncoding);
  const supportsGzip = /\bgzip\b/i.test(acceptEncoding);

  if (!supportsBr && !supportsGzip) {
    next();
    return;
  }

  const originalSend = res.send.bind(res);

  res.send = function compressedSend(body?: unknown): Response {
    // Restore immediately so recursive calls don't re-enter
    res.send = originalSend;

    if (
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
      if (err || !compressed || compressed.length >= rawBuffer!.length) {
        originalSend(rawBuffer);
        return;
      }
      res.setHeader('Content-Encoding', encoding);
      res.setHeader('Content-Length', String(compressed.length));
      // Remove weak/strong ETag mismatch only if not already set; Express handles ETag on send
      originalSend(compressed);
    };

    if (supportsBr) {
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
