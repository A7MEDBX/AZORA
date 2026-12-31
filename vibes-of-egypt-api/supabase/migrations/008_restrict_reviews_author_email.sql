-- ============================================================================
-- Migration 008: Restrict public.reviews.author_email from anon & authenticated
-- ============================================================================
-- Migration 001 granted table-wide SELECT on public.reviews to anon and
-- authenticated. When Migration 007 added author_email ("admin-only, never
-- exposed publicly"), PostgreSQL table-level SELECT privileges automatically
-- extended to author_email because RLS filters rows, not columns.
--
-- This least-privilege migration:
--   1. Revokes table-level SELECT on public.reviews from anon & authenticated.
--   2. Grants explicit column-level SELECT on public review columns ONLY
--      (excluding author_email), preserving existing RLS ("Public can read
--      approved reviews") and public review read functionality.
--   3. Preserves full service_role access for backend API & admin moderation.
-- ============================================================================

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

-- Ensure backend API (service_role) retains full access for public submission & admin moderation
GRANT ALL ON TABLE public.reviews TO service_role;
