-- ============================================================================
-- Migration 009: Phase 2 Evidence-Backed Performance Indexes & Atomic RPCs
-- ============================================================================
-- 1. Evidence-backed indexes matching actual API query/sort/search patterns:
--    - pg_trgm GIN indexes for leading-wildcard ILIKE search & category filters
--    - Partial ORDER BY-aligned indexes (sort_order ASC, created_at DESC)
--      WHERE is_published = TRUE on the 5 core catalog tables
--    - Unfiltered admin sort indexes (created_at DESC) on operational tables
--    - Drop 3 provably redundant prefix/duplicate indexes to reduce write cost
-- 2. Single-query RPC: public.get_admin_dashboard_stats() (16 queries -> 1)
-- 3. Atomic transactional RPCs with row-level FOR UPDATE locking:
--    - public.create_package_atomic(...)
--    - public.update_package_atomic(...)
--    All RPCs are restricted strictly to service_role.
-- ============================================================================

-- ── 1A. Enable pg_trgm for leading-wildcard ILIKE search optimization ──
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Trigram GIN indexes on primary searched text columns (search.service.ts)
-- Trade-off: moderate GIN index maintenance cost on infrequent catalog writes,
-- eliminates full-table Seq Scans on public /api/search leading-wildcard ILIKE queries.
CREATE INDEX IF NOT EXISTS idx_destinations_name_trgm
  ON public.destinations USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tours_title_trgm
  ON public.tours USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_packages_title_trgm
  ON public.packages USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_cruises_title_trgm
  ON public.cruises USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_experiences_title_trgm
  ON public.experiences USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_journal_articles_title_trgm
  ON public.journal_articles USING gin (title gin_trgm_ops);

-- ── 1B. Partial ORDER BY-aligned indexes for published catalog lists ──
-- Every public catalog list filters `is_published = TRUE` and orders by
-- `(sort_order ASC, created_at DESC)`. Existing indexes lead with `is_featured DESC`,
-- preventing ordered index scans. Partial indexes keep size small (published rows only).
CREATE INDEX IF NOT EXISTS idx_destinations_published_order
  ON public.destinations (sort_order ASC, created_at DESC)
  WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS idx_tours_published_order
  ON public.tours (sort_order ASC, created_at DESC)
  WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS idx_packages_published_order
  ON public.packages (sort_order ASC, created_at DESC)
  WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS idx_cruises_published_order
  ON public.cruises (sort_order ASC, created_at DESC)
  WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS idx_experiences_published_order
  ON public.experiences (sort_order ASC, created_at DESC)
  WHERE is_published = TRUE;

-- ── 1C. Unfiltered admin operational sort indexes (created_at DESC) ──
-- Admin lists for inquiries, trip_plans, and reviews default to `ORDER BY created_at DESC`
-- with no status/is_approved filter, which cannot use `(status, created_at DESC)` directly.
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at_desc
  ON public.inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trip_plans_created_at_desc
  ON public.trip_plans (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at_desc
  ON public.reviews (created_at DESC);

-- ── 1D. Drop provably redundant prefix / duplicate indexes ──
-- Shadowed by idx_tours_destination_published (destination_id, is_published, sort_order)
DROP INDEX IF EXISTS public.idx_tours_destination_id;
-- Shadowed by UNIQUE constraint uq_package_itinerary_days_package_day (package_id, day_number)
DROP INDEX IF EXISTS public.idx_package_itinerary_days_package_id;
-- Shadowed by UNIQUE constraint on site_pages(slug)
DROP INDEX IF EXISTS public.idx_site_pages_slug;

-- ── 2. Single-Query Admin Dashboard Stats RPC (reduces 16 queries -> 1) ──
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'catalog', jsonb_build_object(
      'destinations', (
        SELECT jsonb_build_object(
          'total', COUNT(*)::int,
          'published', COUNT(*) FILTER (WHERE is_published = TRUE)::int
        ) FROM public.destinations
      ),
      'tours', (
        SELECT jsonb_build_object(
          'total', COUNT(*)::int,
          'published', COUNT(*) FILTER (WHERE is_published = TRUE)::int
        ) FROM public.tours
      ),
      'packages', (
        SELECT jsonb_build_object(
          'total', COUNT(*)::int,
          'published', COUNT(*) FILTER (WHERE is_published = TRUE)::int
        ) FROM public.packages
      ),
      'cruises', (
        SELECT jsonb_build_object(
          'total', COUNT(*)::int,
          'published', COUNT(*) FILTER (WHERE is_published = TRUE)::int
        ) FROM public.cruises
      ),
      'experiences', (
        SELECT jsonb_build_object(
          'total', COUNT(*)::int,
          'published', COUNT(*) FILTER (WHERE is_published = TRUE)::int
        ) FROM public.experiences
      ),
      'journalArticles', (
        SELECT jsonb_build_object(
          'total', COUNT(*)::int,
          'published', COUNT(*) FILTER (WHERE is_published = TRUE)::int
        ) FROM public.journal_articles
      )
    ),
    'activeSpecialOffers', (SELECT COUNT(*)::int FROM public.special_offers WHERE is_active = TRUE),
    'pendingReviews', (SELECT COUNT(*)::int FROM public.reviews WHERE is_approved = FALSE),
    'newInquiries', (SELECT COUNT(*)::int FROM public.inquiries WHERE status = 'new'),
    'newTripPlans', (SELECT COUNT(*)::int FROM public.trip_plans WHERE status = 'new')
  );
$$;

REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO service_role;

-- ── 3. Atomic Package Create & Update RPCs (Single Transaction + FOR UPDATE) ──
CREATE OR REPLACE FUNCTION public.create_package_atomic(
  p_package JSONB,
  p_destinations JSONB DEFAULT NULL,
  p_itinerary_days JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_package_id UUID;
BEGIN
  INSERT INTO public.packages (
    slug, title, category, duration, duration_days, duration_nights,
    price, rating, reviews_count, badge, image_url, gallery, route,
    hotels, overview, description, highlights, accommodation,
    inclusions, exclusions, translations, is_featured, is_published, sort_order
  )
  VALUES (
    p_package->>'slug',
    p_package->>'title',
    NULLIF(p_package->>'category', ''),
    p_package->>'duration',
    (p_package->>'duration_days')::int,
    (p_package->>'duration_nights')::int,
    (p_package->>'price')::numeric,
    COALESCE((p_package->>'rating')::numeric, 5),
    COALESCE((p_package->>'reviews_count')::int, 0),
    p_package->>'badge',
    p_package->>'image_url',
    COALESCE(ARRAY(SELECT jsonb_array_elements_text(p_package->'gallery')), '{}'::text[]),
    p_package->>'route',
    p_package->>'hotels',
    p_package->>'overview',
    p_package->>'description',
    COALESCE(ARRAY(SELECT jsonb_array_elements_text(p_package->'highlights')), '{}'::text[]),
    p_package->>'accommodation',
    COALESCE(ARRAY(SELECT jsonb_array_elements_text(p_package->'inclusions')), '{}'::text[]),
    COALESCE(ARRAY(SELECT jsonb_array_elements_text(p_package->'exclusions')), '{}'::text[]),
    COALESCE(p_package->'translations', '{}'::jsonb),
    COALESCE((p_package->>'is_featured')::boolean, FALSE),
    COALESCE((p_package->>'is_published')::boolean, FALSE),
    COALESCE((p_package->>'sort_order')::int, 0)
  )
  RETURNING id INTO v_package_id;

  IF p_destinations IS NOT NULL AND jsonb_typeof(p_destinations) = 'array' THEN
    INSERT INTO public.package_destinations (package_id, destination_id, sort_order)
    SELECT
      v_package_id,
      (elem->>'destination_id')::uuid,
      COALESCE((elem->>'sort_order')::int, 0)
    FROM jsonb_array_elements(p_destinations) AS elem;
  END IF;

  IF p_itinerary_days IS NOT NULL AND jsonb_typeof(p_itinerary_days) = 'array' THEN
    INSERT INTO public.package_itinerary_days (
      package_id, destination_id, day_number, title, description,
      meals, accommodation, image_url, translations
    )
    SELECT
      v_package_id,
      NULLIF(elem->>'destination_id', '')::uuid,
      (elem->>'day_number')::int,
      elem->>'title',
      elem->>'description',
      elem->>'meals',
      elem->>'accommodation',
      elem->>'image_url',
      COALESCE(elem->'translations', '{}'::jsonb)
    FROM jsonb_array_elements(p_itinerary_days) AS elem;
  END IF;

  RETURN v_package_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_package_atomic(
  p_package_id UUID,
  p_updates JSONB DEFAULT '{}'::jsonb,
  p_replace_destinations BOOLEAN DEFAULT FALSE,
  p_destinations JSONB DEFAULT NULL,
  p_replace_itinerary_days BOOLEAN DEFAULT FALSE,
  p_itinerary_days JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_locked_id UUID;
BEGIN
  -- Serialize concurrent updates to the same package and verify existence atomically
  SELECT id INTO v_locked_id
  FROM public.packages
  WHERE id = p_package_id
  FOR UPDATE;

  IF v_locked_id IS NULL THEN
    RETURN NULL;
  END IF;

  IF p_updates IS NOT NULL AND p_updates <> '{}'::jsonb THEN
    UPDATE public.packages
    SET
      slug = CASE WHEN p_updates ? 'slug' THEN p_updates->>'slug' ELSE slug END,
      title = CASE WHEN p_updates ? 'title' THEN p_updates->>'title' ELSE title END,
      category = CASE WHEN p_updates ? 'category' THEN p_updates->>'category' ELSE category END,
      duration = CASE WHEN p_updates ? 'duration' THEN p_updates->>'duration' ELSE duration END,
      duration_days = CASE WHEN p_updates ? 'duration_days' THEN (p_updates->>'duration_days')::int ELSE duration_days END,
      duration_nights = CASE WHEN p_updates ? 'duration_nights' THEN (p_updates->>'duration_nights')::int ELSE duration_nights END,
      price = CASE WHEN p_updates ? 'price' THEN (p_updates->>'price')::numeric ELSE price END,
      rating = CASE WHEN p_updates ? 'rating' THEN (p_updates->>'rating')::numeric ELSE rating END,
      reviews_count = CASE WHEN p_updates ? 'reviews_count' THEN (p_updates->>'reviews_count')::int ELSE reviews_count END,
      badge = CASE WHEN p_updates ? 'badge' THEN p_updates->>'badge' ELSE badge END,
      image_url = CASE WHEN p_updates ? 'image_url' THEN p_updates->>'image_url' ELSE image_url END,
      gallery = CASE WHEN p_updates ? 'gallery' THEN COALESCE(ARRAY(SELECT jsonb_array_elements_text(p_updates->'gallery')), '{}'::text[]) ELSE gallery END,
      route = CASE WHEN p_updates ? 'route' THEN p_updates->>'route' ELSE route END,
      hotels = CASE WHEN p_updates ? 'hotels' THEN p_updates->>'hotels' ELSE hotels END,
      overview = CASE WHEN p_updates ? 'overview' THEN p_updates->>'overview' ELSE overview END,
      description = CASE WHEN p_updates ? 'description' THEN p_updates->>'description' ELSE description END,
      highlights = CASE WHEN p_updates ? 'highlights' THEN COALESCE(ARRAY(SELECT jsonb_array_elements_text(p_updates->'highlights')), '{}'::text[]) ELSE highlights END,
      accommodation = CASE WHEN p_updates ? 'accommodation' THEN p_updates->>'accommodation' ELSE accommodation END,
      inclusions = CASE WHEN p_updates ? 'inclusions' THEN COALESCE(ARRAY(SELECT jsonb_array_elements_text(p_updates->'inclusions')), '{}'::text[]) ELSE inclusions END,
      exclusions = CASE WHEN p_updates ? 'exclusions' THEN COALESCE(ARRAY(SELECT jsonb_array_elements_text(p_updates->'exclusions')), '{}'::text[]) ELSE exclusions END,
      translations = CASE WHEN p_updates ? 'translations' THEN COALESCE(p_updates->'translations', '{}'::jsonb) ELSE translations END,
      is_featured = CASE WHEN p_updates ? 'is_featured' THEN (p_updates->>'is_featured')::boolean ELSE is_featured END,
      is_published = CASE WHEN p_updates ? 'is_published' THEN (p_updates->>'is_published')::boolean ELSE is_published END,
      sort_order = CASE WHEN p_updates ? 'sort_order' THEN (p_updates->>'sort_order')::int ELSE sort_order END
    WHERE id = p_package_id;
  END IF;

  IF p_replace_destinations THEN
    DELETE FROM public.package_destinations WHERE package_id = p_package_id;
    IF p_destinations IS NOT NULL AND jsonb_typeof(p_destinations) = 'array' THEN
      INSERT INTO public.package_destinations (package_id, destination_id, sort_order)
      SELECT
        p_package_id,
        (elem->>'destination_id')::uuid,
        COALESCE((elem->>'sort_order')::int, 0)
      FROM jsonb_array_elements(p_destinations) AS elem;
    END IF;
  END IF;

  IF p_replace_itinerary_days THEN
    DELETE FROM public.package_itinerary_days WHERE package_id = p_package_id;
    IF p_itinerary_days IS NOT NULL AND jsonb_typeof(p_itinerary_days) = 'array' THEN
      INSERT INTO public.package_itinerary_days (
        package_id, destination_id, day_number, title, description,
        meals, accommodation, image_url, translations
      )
      SELECT
        p_package_id,
        NULLIF(elem->>'destination_id', '')::uuid,
        (elem->>'day_number')::int,
        elem->>'title',
        elem->>'description',
        elem->>'meals',
        elem->>'accommodation',
        elem->>'image_url',
        COALESCE(elem->'translations', '{}'::jsonb)
      FROM jsonb_array_elements(p_itinerary_days) AS elem;
    END IF;
  END IF;

  RETURN p_package_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_package_atomic(JSONB, JSONB, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_package_atomic(JSONB, JSONB, JSONB) TO service_role;

REVOKE ALL ON FUNCTION public.update_package_atomic(UUID, JSONB, BOOLEAN, JSONB, BOOLEAN, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_package_atomic(UUID, JSONB, BOOLEAN, JSONB, BOOLEAN, JSONB) TO service_role;
