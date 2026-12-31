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

async function warmPublicCatalogCache(): Promise<void> {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || env.NODE_ENV === 'test') {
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
    console.log(`[vibes-of-egypt-api] Catalog cache warmed in ${Date.now() - start}ms`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[vibes-of-egypt-api] Non-fatal cache warmup skipped: ${msg}`);
  }
}

const server = app.listen(env.PORT, () => {
  console.log(
    `[vibes-of-egypt-api] Server listening on port ${env.PORT} (${env.NODE_ENV})`
  );
  void warmPublicCatalogCache();
});

// Keep-alive timeouts aligned above common 60s load-balancer/reverse-proxy idle timeouts
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

const SHUTDOWN_TIMEOUT_MS = 10_000;
let isShuttingDown = false;

function shutdown(signal: string): void {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`[vibes-of-egypt-api] Received ${signal}, shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error(
      `[vibes-of-egypt-api] Graceful shutdown timed out after ${SHUTDOWN_TIMEOUT_MS}ms; forcing exit.`
    );
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  server.close((err) => {
    clearTimeout(forceExitTimer);
    if (err) {
      console.error('[vibes-of-egypt-api] Error during shutdown:', err.message);
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error('[vibes-of-egypt-api] Unhandled promise rejection:', message);
});

process.on('uncaughtException', (err) => {
  console.error('[vibes-of-egypt-api] Uncaught exception:', err.message);
  shutdown('uncaughtException');
});
