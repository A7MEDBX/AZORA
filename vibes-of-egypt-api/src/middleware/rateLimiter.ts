import type { Request } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

const isProd = env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';

/**
 * Extracts and normalizes the client IP address for per-IP rate limiting.
 * Relies on Express `req.ip` (which only honors `X-Forwarded-For` when `TRUST_PROXY` is enabled)
 * and strips the IPv4-mapped IPv6 prefix (`::ffff:`) so IPv4/IPv6 dual-stack sockets share one bucket.
 *
 * Note for Vercel Serverless production: pair these Express limiters with Vercel Firewall / WAF
 * edge rate-limiting rules so abusive traffic is blocked at the edge before invoking functions.
 */
export function getNormalizedClientIp(req: Request): string {
  const raw = req.ip || req.socket.remoteAddress || 'unknown';
  return raw.startsWith('::ffff:') ? raw.slice(7) : raw;
}

/**
 * General API rate limiter applied to /api/*
 * Production: 300 requests / 15 min / IP. Dev/Test: 5000 requests / 15 min / IP.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 300 : 5000,
  keyGenerator: getNormalizedClientIp,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests from this IP, please try again after 15 minutes.',
    },
  },
});

/**
 * Short-burst IP rate limiter for public customer forms
 * (POST /api/inquiries, POST /api/trip-plans, and POST /api/reviews).
 * Blocks rapid-fire bot bursts: default 2 submissions / 60 seconds / IP across all environments.
 */
export const submissionBurstLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.FORM_BURST_LIMIT_MAX,
  keyGenerator: getNormalizedClientIp,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message:
        'You are submitting requests too quickly. Please wait 1 minute before trying again.',
    },
  },
});

/**
 * Sustained per-IP rate limiter for public customer submission forms
 * (POST /api/inquiries, POST /api/trip-plans, and POST /api/reviews share one per-IP quota).
 * Strictly enforced in ALL environments: default 5 submissions / 15 minutes / IP
 * (configurable via FORM_RATE_LIMIT_MAX & FORM_RATE_LIMIT_WINDOW_MINUTES).
 */
export const submissionRateLimiter = rateLimit({
  windowMs: env.FORM_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
  max: env.FORM_RATE_LIMIT_MAX,
  keyGenerator: getNormalizedClientIp,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: `Submission rate limit exceeded (${env.FORM_RATE_LIMIT_MAX} requests per ${env.FORM_RATE_LIMIT_WINDOW_MINUTES} minutes per IP). Please wait before submitting another request.`,
    },
  },
});

/**
 * Brute-force protection on POST /api/admin/auth/login.
 * Production: 10 attempts / 15 min / IP. Dev/Test: 100 attempts / 15 min / IP.
 */
export const adminLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 10 : 100,
  keyGenerator: getNormalizedClientIp,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many login attempts. Please wait 15 minutes before trying again.',
    },
  },
});
