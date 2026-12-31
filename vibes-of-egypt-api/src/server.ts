import app from './app';
import { env } from './config/env';
import { listCruises } from './services/cruise.service';
import { listDestinations } from './services/destination.service';
import { listExperiences } from './services/experience.service';
import { listJournalArticles } from './services/journal.service';
import { listActiveSpecialOffers } from './services/offer.service';
import { listPackages } from './services/package.service';
import { listApprovedReviews } from './services/review.service';
import { listTours } from './services/tour.service';
import { drainBackgroundTasks } from './utils/backgroundTasks';
import { logger } from './utils/logger';

function isServerlessRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

async function warmPublicCatalogCache(): Promise<void> {
  if (
    !env.SUPABASE_URL ||
    !env.SUPABASE_SERVICE_ROLE_KEY ||
    env.NODE_ENV === 'test' ||
    isServerlessRuntime()
  ) {
    return;
  }
  const start = Date.now();
  try {
    // Prime special_offers & slim English caches first (~100KB total instead of ~3MB)
    const warmOpts = { slimTranslations: true };
    await listActiveSpecialOffers('en', warmOpts);
    await Promise.all([
      listDestinations('en', warmOpts),
      listTours({ lang: 'en' }, warmOpts),
      listPackages({ lang: 'en' }, warmOpts),
      listCruises({ lang: 'en' }, warmOpts),
      listExperiences({ lang: 'en' }, warmOpts),
      listJournalArticles({ lang: 'en' }, warmOpts),
      listApprovedReviews({}),
    ]);
    logger.info('catalog_cache_warmed', { durationMs: Date.now() - start });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('catalog_cache_warmup_skipped', { error: msg });
  }
}

const server = app.listen(env.PORT, () => {
  logger.info('server_listening', { port: env.PORT, nodeEnv: env.NODE_ENV });
  void warmPublicCatalogCache();
});

// Keep-alive timeouts aligned above common 60s load-balancer/reverse-proxy idle timeouts
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

const SHUTDOWN_TIMEOUT_MS = 10_000;
const BACKGROUND_DRAIN_TIMEOUT_MS = 5_000;
let isShuttingDown = false;

function shutdown(signal: string): void {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info('server_shutdown_started', { signal });

  const forceExitTimer = setTimeout(() => {
    logger.error('server_shutdown_timeout', { timeoutMs: SHUTDOWN_TIMEOUT_MS });
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  server.close((err) => {
    if (err) {
      clearTimeout(forceExitTimer);
      logger.error('server_shutdown_error', { error: err.message });
      process.exit(1);
      return;
    }

    void drainBackgroundTasks(BACKGROUND_DRAIN_TIMEOUT_MS).then(({ drained, remaining }) => {
      clearTimeout(forceExitTimer);
      if (!drained) {
        logger.warn('background_tasks_drain_incomplete', { remaining });
      }
      logger.info('server_shutdown_complete', { signal, drained });
      process.exit(0);
    });
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  logger.error('unhandled_rejection', { error: message });
});

process.on('uncaughtException', (err) => {
  logger.error('uncaught_exception', { error: err.message });
  shutdown('uncaughtException');
});
