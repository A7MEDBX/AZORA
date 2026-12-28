import dotenv from 'dotenv';
import { z } from 'zod';

const isTestRuntime = process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);
dotenv.config({ override: !isTestRuntime });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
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
    .default('voe-dev-jwt-secret-change-in-production-min-32-chars'),
  JWT_EXPIRES_IN: z.string().min(2).default('7d'),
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
  REVIEWS_AUTO_APPROVE: z.string().trim().optional().default('true'),
  SMTP_HOST: z.string().trim().optional().or(z.literal('')),
  SMTP_PORT: z.coerce.number().int().positive().optional().default(465),
  SMTP_SECURE: z.string().trim().optional().default('true'),
  SMTP_USER: z.string().trim().optional().or(z.literal('')),
  SMTP_PASS: z.string().optional().or(z.literal('')),
  SMTP_FROM: z.string().trim().optional().or(z.literal('')),
  SMTP_TO: z.string().trim().optional().or(z.literal('')),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (
  parsed.data.NODE_ENV === 'production' &&
  parsed.data.JWT_SECRET === 'voe-dev-jwt-secret-change-in-production-min-32-chars'
) {
  console.error('FATAL: Set a strong custom JWT_SECRET in production.');
  process.exit(1);
}

const corsOrigins = parsed.data.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

if (parsed.data.NODE_ENV === 'production' && corsOrigins.includes('*')) {
  console.error('FATAL: CORS_ORIGIN cannot include wildcard "*" in production.');
  process.exit(1);
}

function parseTrustProxy(raw: string): boolean | number | string {
  const normalized = raw.toLowerCase();
  if (normalized === 'false' || normalized === '0' || normalized === '') return false;
  if (normalized === 'true') return 1;
  if (/^\d+$/.test(normalized)) return Number(normalized);
  return raw;
}

export const env = {
  ...parsed.data,
  CORS_ORIGINS: corsOrigins,
  TRUST_PROXY_SETTING: parseTrustProxy(parsed.data.TRUST_PROXY),
  REVIEWS_AUTO_APPROVE_ENABLED: parsed.data.REVIEWS_AUTO_APPROVE.toLowerCase() !== 'false',
};

export type Env = typeof env;
