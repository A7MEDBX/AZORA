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

// CORS configuration
app.use(
  cors({
    origin: env.CORS_ORIGINS.includes('*') ? true : env.CORS_ORIGINS,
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
