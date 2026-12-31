-- ============================================================================
-- Migration 010: Phase 6 Schema Reconciliation, Governance & Infrastructure Hardening
-- File: supabase/migrations/010_phase6_reconcile_and_hardening.sql
--
-- Safe and 100% idempotent to execute on BOTH:
--   (a) Existing production Supabase databases (where ad-hoc columns already exist), AND
--   (b) Clean-room PostgreSQL databases replaying migrations 001 -> 010 from scratch.
--
-- What this migration fixes:
--   1. Reconciles 12 undocumented production columns into versioned migrations:
--      - `translations JSONB NOT NULL DEFAULT '{}'::jsonb` across 8 catalog tables
--      - `request_mode`, `target_type`, `target_slug`, `target_title` on `trip_plans`
--   2. Locks down `public.set_updated_at()` with `SET search_path = public`.
--   3. Hardens `public.site_pages` with missing `updated_at` trigger, explicit
--      REVOKE/GRANT least-privilege rules, and explicit `TO anon, authenticated` RLS policy.
--   4. Adds `updated_at` audit columns + triggers to mutable operational tables
--      (`inquiries`, `trip_plans`, `reviews`).
--   5. Migrates legacy `translations->'_gallery'` arrays on `special_offers` and
--      `journal_articles` into the dedicated `gallery TEXT[]` column and strips `_gallery`.
--   6. Adds automatic `sync_entity_review_stats()` trigger on `public.reviews` so
--      catalog `rating` and `reviews_count` stay synchronized on future review mutations.
--   7. Replaces suboptimal `idx_special_offers_active_window` with a partial
--      ORDER BY-aligned index and adds `idx_media_assets_secure_url` for orphan audits.
--   8. Tightens `trip_plans_status_check` (when no legacy status rows exist), adds
--      `public.notification_outbox` for failed email tracking, and adds
--      `public.revoked_admin_tokens` for serverless-safe admin JWT revocation (no Redis).
--   9. Re-asserts Migration 008 column-level SELECT restriction on `public.reviews`
--      (excluding `author_email` from `anon` and `authenticated`).
-- ============================================================================

-- ── 1. Reconcile undocumented live production columns (idempotent) ──
ALTER TABLE public.destinations
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.tours
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.packages
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.package_itinerary_days
  ADD COLUMN IF NOT EXISTS image_url TEXT NULL,
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.cruises
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.experiences
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.special_offers
  ADD COLUMN IF NOT EXISTS gallery TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.journal_articles
  ADD COLUMN IF NOT EXISTS gallery TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.trip_plans
  ADD COLUMN IF NOT EXISTS request_mode TEXT NOT NULL DEFAULT 'custom',
  ADD COLUMN IF NOT EXISTS target_type TEXT NULL,
  ADD COLUMN IF NOT EXISTS target_slug TEXT NULL,
  ADD COLUMN IF NOT EXISTS target_title TEXT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_trip_plans_request_mode'
      AND conrelid = 'public.trip_plans'::regclass
  ) THEN
    ALTER TABLE public.trip_plans
      ADD CONSTRAINT chk_trip_plans_request_mode
      CHECK (request_mode IN ('custom', 'specific'));
  END IF;
END $$;

-- ── 2. Lock down public.set_updated_at() search_path (Supabase Linter compliance) ──
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ── 3. Harden public.site_pages (trigger + explicit GRANT/REVOKE + scoped RLS) ──
DROP TRIGGER IF EXISTS trg_site_pages_set_updated_at ON public.site_pages;
CREATE TRIGGER trg_site_pages_set_updated_at
  BEFORE UPDATE ON public.site_pages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

REVOKE ALL ON TABLE public.site_pages FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.site_pages TO anon, authenticated;
GRANT ALL ON TABLE public.site_pages TO service_role;

DROP POLICY IF EXISTS "Public can read published site pages" ON public.site_pages;
CREATE POLICY "Public can read published site pages"
  ON public.site_pages
  FOR SELECT
  TO anon, authenticated
  USING (is_published = TRUE);

-- ── 4. Add updated_at audit columns + triggers on mutable operational tables ──
ALTER TABLE public.inquiries
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.trip_plans
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

DROP TRIGGER IF EXISTS trg_inquiries_set_updated_at ON public.inquiries;
CREATE TRIGGER trg_inquiries_set_updated_at
  BEFORE UPDATE ON public.inquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_trip_plans_set_updated_at ON public.trip_plans;
CREATE TRIGGER trg_trip_plans_set_updated_at
  BEFORE UPDATE ON public.trip_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reviews_set_updated_at ON public.reviews;
CREATE TRIGGER trg_reviews_set_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ── 5. Migrate legacy translations->'_gallery' into dedicated gallery TEXT[] column ──
UPDATE public.special_offers
SET
  gallery = CASE
    WHEN COALESCE(cardinality(gallery), 0) = 0
      AND jsonb_typeof(translations->'_gallery') = 'array'
    THEN ARRAY(SELECT jsonb_array_elements_text(translations->'_gallery'))
    ELSE gallery
  END,
  translations = translations - '_gallery'
WHERE translations ? '_gallery';

UPDATE public.journal_articles
SET
  gallery = CASE
    WHEN COALESCE(cardinality(gallery), 0) = 0
      AND jsonb_typeof(translations->'_gallery') = 'array'
    THEN ARRAY(SELECT jsonb_array_elements_text(translations->'_gallery'))
    ELSE gallery
  END,
  translations = translations - '_gallery'
WHERE translations ? '_gallery';

-- ── 6. Synchronize catalog rating & reviews_count when reviews change ──
CREATE OR REPLACE FUNCTION public.recompute_entity_review_stats(
  p_entity_type TEXT,
  p_entity_slug TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
  v_avg NUMERIC(3, 2);
BEGIN
  IF p_entity_type IS NULL OR p_entity_slug IS NULL OR p_entity_type = 'general' THEN
    RETURN;
  END IF;

  SELECT
    COUNT(*)::int,
    COALESCE(ROUND(AVG(rating)::numeric, 2), 5.00)::numeric(3, 2)
  INTO v_count, v_avg
  FROM public.reviews
  WHERE is_approved = TRUE
    AND entity_type = p_entity_type
    AND entity_slug = p_entity_slug;

  IF p_entity_type = 'tour' THEN
    UPDATE public.tours
    SET reviews_count = v_count, rating = v_avg
    WHERE slug = p_entity_slug;
  ELSIF p_entity_type = 'package' THEN
    UPDATE public.packages
    SET reviews_count = v_count, rating = v_avg
    WHERE slug = p_entity_slug;
  ELSIF p_entity_type = 'cruise' THEN
    UPDATE public.cruises
    SET reviews_count = v_count, rating = v_avg
    WHERE slug = p_entity_slug;
  ELSIF p_entity_type = 'experience' THEN
    UPDATE public.experiences
    SET reviews_count = v_count, rating = v_avg
    WHERE slug = p_entity_slug;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.recompute_entity_review_stats(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recompute_entity_review_stats(TEXT, TEXT) TO service_role;

CREATE OR REPLACE FUNCTION public.trg_sync_entity_review_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recompute_entity_review_stats(OLD.entity_type, OLD.entity_slug);
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND (
    OLD.entity_type IS DISTINCT FROM NEW.entity_type OR
    OLD.entity_slug IS DISTINCT FROM NEW.entity_slug
  ) THEN
    PERFORM public.recompute_entity_review_stats(OLD.entity_type, OLD.entity_slug);
  END IF;

  PERFORM public.recompute_entity_review_stats(NEW.entity_type, NEW.entity_slug);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_sync_entity_stats ON public.reviews;
CREATE TRIGGER trg_reviews_sync_entity_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sync_entity_review_stats();

-- ── 7. Replace suboptimal special_offers index & add media_assets lookup index ──
-- offer.service.ts filters `is_active = TRUE` and orders by `(sort_order ASC, created_at DESC)`,
-- evaluating starts_at/ends_at live in memory. Leading with (starts_at, ends_at) blocked ordered scans.
DROP INDEX IF EXISTS public.idx_special_offers_active_window;
CREATE INDEX IF NOT EXISTS idx_special_offers_active_order
  ON public.special_offers (sort_order ASC, created_at DESC)
  WHERE is_active = TRUE;

-- Accelerates orphan media audits matching catalog URLs against public.media_assets
CREATE INDEX IF NOT EXISTS idx_media_assets_secure_url
  ON public.media_assets (secure_url);

-- ── 8. Notification Outbox table for resilient lead alert delivery (SCALE-02) ──
CREATE TABLE IF NOT EXISTS public.notification_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email')),
  category TEXT NOT NULL,
  submission_id UUID NULL,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'failed' CHECK (status IN ('pending', 'sent', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 1 CHECK (attempts >= 0),
  last_error TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_outbox_status_created
  ON public.notification_outbox (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_notification_outbox_set_updated_at ON public.notification_outbox;
CREATE TRIGGER trg_notification_outbox_set_updated_at
  BEFORE UPDATE ON public.notification_outbox
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.notification_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.notification_outbox FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.notification_outbox TO service_role;

-- Serverless-safe Admin JWT revocation store in PostgreSQL (zero extra Redis vendor)
CREATE TABLE IF NOT EXISTS public.revoked_admin_tokens (
  jti TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_revoked_admin_tokens_expires_at
  ON public.revoked_admin_tokens (expires_at);

ALTER TABLE public.revoked_admin_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.revoked_admin_tokens FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.revoked_admin_tokens TO service_role;

-- Tighten trip_plans.status constraint safely ONLY when no legacy rows exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.trip_plans
    WHERE status IN ('in_progress', 'responded', 'closed')
  ) THEN
    ALTER TABLE public.trip_plans DROP CONSTRAINT IF EXISTS trip_plans_status_check;
    ALTER TABLE public.trip_plans
      ADD CONSTRAINT trip_plans_status_check
      CHECK (status IN ('new', 'reviewing', 'contacted', 'completed', 'cancelled'));
  END IF;
END $$;

-- ── 9. Re-assert least-privilege column grants on public.reviews (Migration 008) ──
REVOKE SELECT ON TABLE public.reviews FROM anon, authenticated;
GRANT SELECT (
  id,
  author_name,
  author_location,
  author_avatar_url,
  rating,
  review_date,
  title,
  comment,
  entity_type,
  entity_slug,
  entity_title,
  is_approved,
  is_featured,
  created_at
) ON TABLE public.reviews TO anon, authenticated;
GRANT ALL ON TABLE public.reviews TO service_role;
