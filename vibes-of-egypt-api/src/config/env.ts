import dotenv from 'dotenv';
import { z } from 'zod';

const DEFAULT_DEV_JWT_SECRET = 'voe-dev-jwt-secret-change-in-production-min-32-chars';
const LOCAL_ORIGIN_REGEX =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/i;

const isTestRuntime = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);
const isProductionRuntime =
  process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';

// Never let a local .env file override platform-injected production environment variables
dotenv.config({ override: !isTestRuntime && !isProductionRuntime });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  VERCEL_ENV: z.string().trim().optional(),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  PUBLIC_SITE_URL: z.string().url().default('https://vibesofegypt.com'),
  TRUST_PROXY: z.string().trim().optional().default('false'),
  FORM_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(5),
  FORM_RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  FORM_BURST_LIMIT_MAX: z.coerce.number().int().min(1).max(100).default(2),
  SUPABASE_URL: z
    .string()
    .url('SUPABASE_URL must be a valid URL')
    .optional()
    .or(z.literal('')),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().or(z.literal('')),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters')
    .default(DEFAULT_DEV_JWT_SECRET),
  JWT_EXPIRES_IN: z.string().min(2).default('8h'),
  ADMIN_EMAIL: z.string().email().optional().or(z.literal('')),
  ADMIN_PASSWORD: z.string().optional().or(z.literal('')),
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional().or(z.literal('')),
  CLOUDINARY_API_KEY: z.string().trim().optional().or(z.literal('')),
  CLOUDINARY_API_SECRET: z.string().trim().optional().or(z.literal('')),
  DEEPL_API_KEY: z.string().trim().optional().or(z.literal('')),
  DEEPL_API_URL: z.string().trim().optional().or(z.literal('')),
  GOOGLE_TRANSLATE_API_KEY: z.string().trim().optional().or(z.literal('')),
  LIBRETRANSLATE_URL: z.string().trim().optional().or(z.literal('')),
  LIBRETRANSLATE_API_KEY: z.string().trim().optional().or(z.literal('')),
  AUTO_TRANSLATE_ENABLED: z.string().trim().optional().default('true'),
  ALLOW_UNOFFICIAL_TRANSLATE_FALLBACK: z.string().trim().optional().default('false'),
  REVIEWS_AUTO_APPROVE: z.string().trim().optional().default('true'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).optional(),
  SENTRY_DSN: z.string().trim().optional().or(z.literal('')),
  SMTP_HOST: z.string().trim().optional().or(z.literal('')),
  SMTP_PORT: z.coerce.number().int().positive().optional().default(465),
  SMTP_SECURE: z.string().trim().optional().default('true'),
  SMTP_USER: z.string().trim().optional().or(z.literal('')),
  SMTP_PASS: z.string().optional().or(z.literal('')),
  SMTP_FROM: z.string().trim().optional().or(z.literal('')),
  SMTP_TO: z.string().trim().optional().or(z.literal('')),
});

function parseTrustProxy(raw: string): boolean | number | string {
  const normalized = raw.toLowerCase();
  if (normalized === 'false' || normalized === '0' || normalized === '') return false;
  if (normalized === 'true') return 1;
  if (/^\d+$/.test(normalized)) return Number(normalized);
  return raw;
}

function isWeakPlaceholderSecret(secret: string): boolean {
  const lower = secret.toLowerCase();
  return (
    secret === DEFAULT_DEV_JWT_SECRET ||
    lower.includes('replace-with-') ||
    lower.includes('change-in-production') ||
    lower.includes('changeme')
  );
}

export function parseAndValidateEnv(rawEnv: Record<string, string | undefined>) {
  // Vercel production deployments MUST enforce production posture even if a stale
  // NODE_ENV=development variable was accidentally configured in Vercel settings.
  const effectiveNodeEnv =
    rawEnv.VERCEL_ENV === 'production' ? 'production' : rawEnv.NODE_ENV;

  // On Vercel production, requests always traverse Vercel's trusted edge proxy;
  // default TRUST_PROXY to "1" when unset so per-IP rate limiting reads real client IPs.
  const effectiveTrustProxy =
    rawEnv.TRUST_PROXY !== undefined && rawEnv.TRUST_PROXY.trim() !== ''
      ? rawEnv.TRUST_PROXY
      : rawEnv.VERCEL_ENV === 'production'
        ? '1'
        : undefined;

  const parsed = envSchema.safeParse({
    ...rawEnv,
    ...(effectiveNodeEnv !== undefined ? { NODE_ENV: effectiveNodeEnv } : {}),
    ...(effectiveTrustProxy !== undefined ? { TRUST_PROXY: effectiveTrustProxy } : {}),
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid environment variables: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`
    );
  }

  const isProd = parsed.data.NODE_ENV === 'production';
  const corsOrigins = parsed.data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (isProd) {
    if (isWeakPlaceholderSecret(parsed.data.JWT_SECRET)) {
      throw new Error('FATAL: Set a strong custom JWT_SECRET in production.');
    }

    if (!rawEnv.CORS_ORIGIN || !rawEnv.CORS_ORIGIN.trim() || corsOrigins.length === 0) {
      throw new Error('FATAL: Explicit CORS_ORIGIN allowlist is required in production.');
    }

    if (corsOrigins.includes('*')) {
      throw new Error('FATAL: CORS_ORIGIN cannot include wildcard "*" in production.');
    }

    for (const origin of corsOrigins) {
      if (!/^https:\/\//i.test(origin) || LOCAL_ORIGIN_REGEX.test(origin)) {
        throw new Error(
          `FATAL: Production CORS_ORIGIN must only contain HTTPS non-local origins (invalid: "${origin}").`
        );
      }
    }

    if (!parsed.data.SUPABASE_URL || !parsed.data.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error(
        'FATAL: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production.'
      );
    }
  }

  return {
    ...parsed.data,
    PUBLIC_SITE_URL: parsed.data.PUBLIC_SITE_URL.replace(/\/+$/, ''),
    CORS_ORIGINS: corsOrigins,
    TRUST_PROXY_SETTING: parseTrustProxy(parsed.data.TRUST_PROXY),
    REVIEWS_AUTO_APPROVE_ENABLED: parsed.data.REVIEWS_AUTO_APPROVE.toLowerCase() !== 'false',
    ALLOW_UNOFFICIAL_TRANSLATE_FALLBACK_ENABLED:
      parsed.data.ALLOW_UNOFFICIAL_TRANSLATE_FALLBACK.toLowerCase() === 'true',
  };
}

let resolvedEnv: ReturnType<typeof parseAndValidateEnv>;
try {
  resolvedEnv = parseAndValidateEnv(process.env);
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}

export const env = resolvedEnv;
export type Env = typeof env;
