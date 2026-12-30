import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { compressResponse } from './middleware/compress';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { apiRateLimiter } from './middleware/rateLimiter';
import apiRoutes from './routes';

const app = express();

// Hide Express technology signature
app.disable('x-powered-by');

// Only trust proxy headers (X-Forwarded-For) when explicitly enabled via TRUST_PROXY
// Prevents attackers from spoofing X-Forwarded-For to bypass IP rate limits on direct connections
app.set('trust proxy', env.TRUST_PROXY_SETTING);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const LOCAL_DEV_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/i;

const OFFICIAL_PRODUCTION_ORIGINS = new Set([
  'https://www.vibesofegypt.com',
  'https://vibesofegypt.com',
  'https://vibes-of-egypt.vercel.app',
  'https://vibes-of-egypt-dash.vercel.app',
]);

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser / same-origin requests with no Origin header
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (
        env.CORS_ORIGINS.includes('*') ||
        env.CORS_ORIGINS.includes(normalizedOrigin) ||
        OFFICIAL_PRODUCTION_ORIGINS.has(normalizedOrigin)
      ) {
        callback(null, true);
        return;
      }
      // In non-production dev/test, allow local loopback & LAN dev origins (e.g. 127.0.0.1:3000)
      if (env.NODE_ENV !== 'production' && LOCAL_DEV_ORIGIN_REGEX.test(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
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
