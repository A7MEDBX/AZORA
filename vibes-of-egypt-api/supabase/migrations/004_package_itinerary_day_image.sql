-- Add image_url column to package_itinerary_days so day-by-day package photos persist
ALTER TABLE public.package_itinerary_days
ADD COLUMN IF NOT EXISTS image_url TEXT;
