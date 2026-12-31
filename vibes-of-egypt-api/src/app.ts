import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { compressResponse } from './middleware/compress';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { apiRateLimiter } from './middleware/rateLimiter';
import { requestLogger } from './middleware/requestLogger';
import apiRoutes from './routes';

const app = express();

// Hide Express technology signature
app.disable('x-powered-by');

// Only trust proxy headers (X-Forwarded-For) when explicitly enabled via TRUST_PROXY
// Prevents attackers from spoofing X-Forwarded-For to bypass IP rate limits on direct connections
app.set('trust proxy', env.TRUST_PROXY_SETTING);

// Security headers tailored for a pure JSON REST API
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const LOCAL_DEV_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/i;

export function isCorsOriginAllowed(
  origin: string | undefined,
  options: { nodeEnv?: string; allowedOrigins?: string[] } = {}
): boolean {
  // Allow non-browser / same-origin requests with no Origin header
  if (!origin) {
    return true;
  }

  const nodeEnv = options.nodeEnv ?? env.NODE_ENV;
  const allowedOrigins = options.allowedOrigins ?? env.CORS_ORIGINS;
  const normalizedOrigin = origin.replace(/\/+$/, '');

  if (nodeEnv !== 'production' && allowedOrigins.includes('*')) {
    return true;
  }

  if (allowedOrigins.includes(normalizedOrigin)) {
    return true;
  }

  // In non-production dev/test only, allow local loopback & LAN dev origins
  if (nodeEnv !== 'production' && LOCAL_DEV_ORIGIN_REGEX.test(normalizedOrigin)) {
    return true;
  }

  return false;
}

// Assign X-Request-Id and emit structured PII-safe HTTP access logs
app.use(requestLogger);

// CORS configuration (strictly controlled via CORS_ORIGIN env variable)
app.use(
  cors({
    origin: (origin, callback) => {
      const activeNodeEnv =
        process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production'
          ? 'production'
          : env.NODE_ENV;
      callback(null, isCorsOriginAllowed(origin, { nodeEnv: activeNodeEnv }));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'Retry-After'],
  })
);

// Body parsers with strict 50kb payload limits to prevent oversized payload abuse
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));

// Brotli / Gzip response compression for JSON payloads
app.use(compressResponse);

// Mount API routes with general API rate limiter
app.use('/api', apiRateLimiter, apiRoutes);

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

export default app;
