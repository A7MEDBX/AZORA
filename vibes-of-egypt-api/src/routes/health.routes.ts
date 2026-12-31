import { Router, type Request, type Response } from 'express';
import { env } from '../config/env';
import { getSupabaseClient } from '../config/supabase';
import { getActiveBackgroundTaskCount } from '../utils/backgroundTasks';
import { getCatalogCacheStats } from '../utils/catalogCache';

const router = Router();
const READINESS_TIMEOUT_MS = 3_000;

/**
 * Fast liveness endpoint — confirms the Express runtime is responsive.
 */
router.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptimeSec: Math.round(process.uptime()),
  });
});

/**
 * Deep readiness probe — verifies Supabase database connectivity (3s timeout)
 * and reports non-sensitive infrastructure/dependency readiness flags.
 * Returns HTTP 200 when ready, HTTP 503 when database is unconfigured or unreachable.
 */
router.get('/ready', async (_req: Request, res: Response) => {
  const startedAt = performance.now();
  const isProd =
    env.NODE_ENV === 'production' ||
    process.env.NODE_ENV === 'production' ||
    process.env.VERCEL_ENV === 'production';

  const dependencies = {
    database: 'down' as 'up' | 'down',
    databaseLatencyMs: null as number | null,
    atomicRpcsDeployed: null as boolean | null,
    cloudinaryConfigured: Boolean(
      env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
    ),
    smtpConfigured: Boolean(
      env.SMTP_HOST &&
        env.SMTP_USER &&
        env.SMTP_PASS &&
        env.SMTP_PASS !== 'YOUR_EMAIL_PASSWORD_HERE'
    ),
  };

  let dbErrorDetail: string | undefined;

  try {
    const supabase = getSupabaseClient();
    const dbCheckPromise = (async () => {
      const { error } = await supabase
        .from('destinations')
        .select('id', { count: 'exact', head: true });
      if (error) {
        throw new Error(error.message);
      }

      if (typeof supabase.rpc === 'function') {
        const { error: rpcError } = await supabase.rpc('get_admin_dashboard_stats');
        if (!rpcError) {
          dependencies.atomicRpcsDeployed = true;
        } else if (rpcError.code === 'PGRST202') {
          dependencies.atomicRpcsDeployed = false;
        }
      }
    })();

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`Database readiness check timed out after ${READINESS_TIMEOUT_MS}ms`));
      }, READINESS_TIMEOUT_MS);
      timer.unref?.();
    });

    try {
      await Promise.race([dbCheckPromise, timeoutPromise]);
      dependencies.database = 'up';
      dependencies.databaseLatencyMs = Math.round(performance.now() - startedAt);
    } finally {
      if (timer) clearTimeout(timer);
    }
  } catch (err) {
    dependencies.database = 'down';
    dependencies.databaseLatencyMs = Math.round(performance.now() - startedAt);
    dbErrorDetail = err instanceof Error ? err.message : 'Database readiness check failed';
  }

  const isReady = dependencies.database === 'up';
  const cacheStats = getCatalogCacheStats();

  res.status(isReady ? 200 : 503).json({
    status: isReady ? 'ready' : 'degraded',
    timestamp: new Date().toISOString(),
    uptimeSec: Math.round(process.uptime()),
    dependencies,
    runtime: {
      cacheEntries: cacheStats.entries,
      activeBackgroundTasks: getActiveBackgroundTaskCount(),
    },
    ...(!isReady && !isProd && dbErrorDetail ? { detail: dbErrorDetail } : {}),
  });
});

export default router;
