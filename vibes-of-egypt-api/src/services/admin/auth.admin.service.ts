import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { createResilientSupabaseFetch, getSupabaseClient } from '../../config/supabase';
import { AppError } from '../../types/api';
import type { AdminUser } from '../../types/express';
import { logger } from '../../utils/logger';
import type { AdminLoginInput } from '../../validators/admin/auth.admin.validator';

export const ADMIN_JWT_ISSUER = 'vibes-of-egypt-api';
export const ADMIN_JWT_AUDIENCE = 'vibes-of-egypt-admin';

interface AdminJwtPayload {
  sub: string;
  email: string;
  role: 'admin';
  jti?: string;
  iss?: string;
  aud?: string | string[];
  iat?: number;
  exp?: number;
}

export interface AdminLoginResult {
  token: string;
  user: AdminUser;
}

export interface VerifiedAdminSession {
  user: AdminUser;
  jti?: string;
  exp?: number;
}

// Process-local fast-path JTI cache backed by Supabase PostgreSQL (`public.revoked_admin_tokens`)
// so admin logout revocation persists across all Vercel serverless isolates without needing Redis.
const revokedTokenJtis = new Map<string, number>();

function pruneExpiredRevocations(): void {
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of revokedTokenJtis.entries()) {
    if (exp <= nowSec) {
      revokedTokenJtis.delete(jti);
    }
  }
}

export function revokeAdminToken(jti: string | undefined, exp?: number): void {
  if (!jti) return;
  pruneExpiredRevocations();
  const fallbackExp = Math.floor(Date.now() / 1000) + 24 * 60 * 60;
  revokedTokenJtis.set(jti, typeof exp === 'number' ? exp : fallbackExp);
}

/**
 * Revokes an admin token locally AND persists the JTI in Supabase PostgreSQL
 * (`public.revoked_admin_tokens`) so logout is enforced across all Vercel
 * serverless isolates with zero extra infrastructure (no Redis required).
 */
export async function revokeAdminTokenAsync(
  jti: string | undefined,
  exp?: number,
  options?: { useDatabaseInTest?: boolean }
): Promise<void> {
  if (!jti) return;
  revokeAdminToken(jti, exp);

  const shouldUseDb =
    options?.useDatabaseInTest === true ||
    (Boolean(
      (env.SUPABASE_URL || process.env.SUPABASE_URL) &&
        (env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
    ) &&
      process.env.NODE_ENV !== 'test');
  if (!shouldUseDb) return;

  try {
    const supabase = getSupabaseClient();
    const expiresAtIso = new Date(
      (typeof exp === 'number' ? exp : Math.floor(Date.now() / 1000) + 24 * 60 * 60) * 1000
    ).toISOString();

    const { error } = await supabase.from('revoked_admin_tokens').upsert(
      { jti, expires_at: expiresAtIso },
      { onConflict: 'jti' }
    );

    // Gracefully skip if Migration 010 (`revoked_admin_tokens`) has not yet been applied
    if (error && error.code !== 'PGRST205') {
      logger.warn('admin_token_revocation_persist_failed', { code: error.code });
    }
  } catch (err) {
    logger.warn('admin_token_revocation_persist_error', {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export function isAdminTokenRevoked(jti: string | undefined): boolean {
  if (!jti) return false;
  pruneExpiredRevocations();
  return revokedTokenJtis.has(jti);
}

export async function isAdminTokenRevokedAsync(
  jti: string | undefined,
  options?: { useDatabaseInTest?: boolean }
): Promise<boolean> {
  if (!jti) return false;
  if (isAdminTokenRevoked(jti)) return true;

  const shouldUseDb =
    options?.useDatabaseInTest === true ||
    (Boolean(
      (env.SUPABASE_URL || process.env.SUPABASE_URL) &&
        (env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
    ) &&
      process.env.NODE_ENV !== 'test');
  if (!shouldUseDb) return false;

  try {
    const supabase = getSupabaseClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('revoked_admin_tokens')
      .select('jti, expires_at')
      .eq('jti', jti)
      .gt('expires_at', nowIso)
      .maybeSingle();

    if (error) {
      if (error.code !== 'PGRST205') {
        logger.warn('admin_token_revocation_lookup_failed', { code: error.code });
      }
      return false;
    }

    if (data) {
      const expMs = Date.parse(String((data as { expires_at?: string }).expires_at ?? ''));
      revokeAdminToken(jti, Number.isFinite(expMs) ? Math.floor(expMs / 1000) : undefined);
      return true;
    }
  } catch (err) {
    logger.warn('admin_token_revocation_lookup_error', {
      error: err instanceof Error ? err.message : String(err),
    });
  }

  return false;
}

export function clearRevokedAdminTokensForTests(): void {
  revokedTokenJtis.clear();
}

/**
 * Constant-time string comparison using fixed-length SHA-256 digests so
 * length differences do not create an early-return timing oracle.
 */
function safeEqual(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a, 'utf8').digest();
  const hashB = createHash('sha256').update(b, 'utf8').digest();
  return timingSafeEqual(hashA, hashB);
}

function signAdminToken(user: AdminUser): string {
  const payload: AdminJwtPayload = {
    sub: user.id,
    email: user.email,
    role: 'admin',
  };

  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    issuer: ADMIN_JWT_ISSUER,
    audience: ADMIN_JWT_AUDIENCE,
    jwtid: randomUUID(),
  };

  return jwt.sign(payload, env.JWT_SECRET, options);
}

/**
 * Authenticates admin credentials on the backend and issues a signed HS256 JWT.
 * Supports:
 *  1. Direct env-configured admin (`ADMIN_EMAIL` + `ADMIN_PASSWORD`), and/or
 *  2. Admin users created via `npm run create-admin` in Supabase (`app_metadata.role === 'admin'`).
 */
export async function loginAdmin(input: AdminLoginInput): Promise<AdminLoginResult> {
  const normalizedEmail = input.email.trim().toLowerCase();

  // 1. Check direct env-configured admin credentials if both are set
  if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const emailMatches = safeEqual(normalizedEmail, env.ADMIN_EMAIL.trim().toLowerCase());
    const passwordMatches = safeEqual(input.password, env.ADMIN_PASSWORD);

    if (emailMatches && passwordMatches) {
      const user: AdminUser = {
        id: '00000000-0000-0000-0000-000000000001',
        email: normalizedEmail,
      };
      return { token: signAdminToken(user), user };
    }
  }

  // 2. Verify against Supabase Auth server-side (stateless ephemeral client with 10s timeout)
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const authClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        fetch: createResilientSupabaseFetch({ maxRetries: 0 }),
      },
    });

    const { data, error } = await authClient.auth.signInWithPassword({
      email: normalizedEmail,
      password: input.password,
    });

    if (!error && data.user) {
      const appMetadata = data.user.app_metadata as Record<string, unknown> | undefined;
      if (appMetadata?.role !== 'admin') {
        // Return uniform 401 on login to avoid enumerating valid non-admin accounts
        throw new AppError('Invalid administrator email or password', 401, 'INVALID_CREDENTIALS');
      }

      const user: AdminUser = {
        id: data.user.id,
        email: data.user.email ?? normalizedEmail,
      };
      return { token: signAdminToken(user), user };
    }
  }

  throw new AppError('Invalid administrator email or password', 401, 'INVALID_CREDENTIALS');
}

/**
 * Verifies a backend-issued HS256 Admin JWT, enforces issuer/audience/role/revocation,
 * and returns session metadata.
 */
export function verifyAdminJwtSession(token: string): VerifiedAdminSession {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: ADMIN_JWT_ISSUER,
      audience: ADMIN_JWT_AUDIENCE,
    }) as AdminJwtPayload;

    if (!decoded || typeof decoded !== 'object' || decoded.role !== 'admin' || !decoded.sub) {
      throw new AppError('Admin privileges are required to access this resource', 403, 'FORBIDDEN');
    }

    if (isAdminTokenRevoked(decoded.jti)) {
      throw new AppError('Authentication token has been revoked', 401, 'UNAUTHORIZED');
    }

    return {
      user: {
        id: decoded.sub,
        email: decoded.email ?? '',
      },
      jti: decoded.jti,
      exp: decoded.exp,
    };
  } catch (err: unknown) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError('Invalid or expired authentication token', 401, 'UNAUTHORIZED');
  }
}

/**
 * Async variant used by Express middleware to verify both process-local and
 * Supabase PostgreSQL (`revoked_admin_tokens`) revocation across serverless isolates.
 */
export async function verifyAdminJwtSessionAsync(token: string): Promise<VerifiedAdminSession> {
  const session = verifyAdminJwtSession(token);
  if (await isAdminTokenRevokedAsync(session.jti)) {
    throw new AppError('Authentication token has been revoked', 401, 'UNAUTHORIZED');
  }
  return session;
}

/**
 * Verifies a backend-issued HS256 Admin JWT and returns `{ id, email }`.
 */
export function verifyAdminJwt(token: string): AdminUser {
  return verifyAdminJwtSession(token).user;
}
