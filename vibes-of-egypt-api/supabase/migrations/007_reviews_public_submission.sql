-- ============================================================================
-- Migration 007: Public Guest Reviews Submission Support
-- ============================================================================
-- Adds private reviewer email (admin-only, never exposed publicly) and
-- optional editorial review headline/title to public.reviews.
-- Safe and idempotent to run multiple times.
-- ============================================================================

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS author_email TEXT NULL;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS title TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_approved_created
  ON public.reviews (is_approved, created_at DESC);
