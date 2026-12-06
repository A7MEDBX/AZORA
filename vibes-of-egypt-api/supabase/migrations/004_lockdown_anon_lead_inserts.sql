-- ============================================================================
-- Migration 004: Revoke direct anonymous INSERT on lead capture tables
-- ============================================================================
-- All public Contact Inquiries and Trip Plans are submitted exclusively through
-- `vibes-of-egypt-api` (which enforces IP rate limiting, burst limits, honeypot
-- anti-bot checks, and strict Zod sanitization before writing via service_role).
-- Revoking direct `anon` / `authenticated` INSERT prevents attackers with the
-- public Supabase anon key from bypassing backend IP rate limits.

DROP POLICY IF EXISTS "Public can submit inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Public can submit trip plans" ON public.trip_plans;

REVOKE INSERT ON TABLE public.inquiries, public.trip_plans FROM anon, authenticated;
