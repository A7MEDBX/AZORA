-- ============================================================================
-- Migration 005: Add gallery column to special_offers and journal_articles
-- ============================================================================
-- Safe and idempotent to run multiple times.
-- ============================================================================

ALTER TABLE public.special_offers
  ADD COLUMN IF NOT EXISTS gallery TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE public.journal_articles
  ADD COLUMN IF NOT EXISTS gallery TEXT[] NOT NULL DEFAULT '{}';
