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

function shutdown(signal: string): void {
  console.log(`[vibes-of-egypt-api] Received ${signal}, shutting down gracefully...`);
  server.close((err) => {
    if (err) {
      console.error('[vibes-of-egypt-api] Error during shutdown:', err);
      process.exit(1);
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
