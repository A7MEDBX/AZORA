import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mapDestination } from '../src/mappers/destination.mapper';
import { mapTour } from '../src/mappers/tour.mapper';
import { mapPackage } from '../src/mappers/package.mapper';
import { mapCruise } from '../src/mappers/cruise.mapper';
import { mapExperience } from '../src/mappers/experience.mapper';
import { mapSpecialOffer } from '../src/mappers/offer.mapper';
import { mapJournalArticle } from '../src/mappers/journal.mapper';
import { mapReview } from '../src/mappers/review.mapper';
import { applyActiveOffer } from '../src/services/offer.service';
import { mapDbError, throwDbError } from '../src/utils/dbError';
import {
  cachedCatalogQuery,
  getCatalogCacheStats,
  invalidateCatalogCache,
} from '../src/utils/catalogCache';
import {
  isSafeUrlOrPath,
  sanitizeMultiline,
  sanitizePostgrestSearch,
  sanitizeSingleLine,
} from '../src/utils/sanitize';
import type { SpecialOfferDto } from '../src/types/catalog';

describe('Mappers, Error Mapping, Cache & Sanitization', () => {
  describe('DTO Mappers (snake_case -> camelCase + translations)', () => {
    it('maps destination row cleanly with translations & null-safe defaults', () => {
      const dto = mapDestination(
        {
          id: 'd1',
          slug: 'luxor',
          name: 'Luxor',
          arabic_name: 'الأقصر',
          tagline: 'Open-air museum',
          category: 'Ancient',
          image_url: '/images/destinations/luxor.jpg',
          hero_image_url: '/images/destinations/luxor.jpg',
          starting_price: '150.50',
          short_description: null,
          description: 'Historic Thebes.',
          highlights: null,
          gallery: null,
          best_time_to_visit: null,
          practical_info: {},
          translations: { ar: { name: 'الأقصر' } },
          is_featured: true,
          is_published: true,
          sort_order: 1,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
        4
      );
      expect(dto.startingPrice).toBe(150.5);
      expect(dto.tourCount).toBe(4);
      expect(dto.highlights).toEqual([]);
      expect(dto.translations).toEqual({ ar: { name: 'الأقصر' } });
    });

    it('maps tour, package (+ itinerary day image_url & translations), cruise, experience, offer, journal, review', () => {
      const tour = mapTour({
        id: 't1',
        destination_id: 'd1',
        slug: 'giza-tour',
        title: 'Giza Tour',
        subheadline: null,
        category: 'Daily',
        city: 'Cairo',
        duration: '8h',
        price: '120',
        rating: '4.9',
        reviews_count: 10,
        badge: 'VIP',
        image_url: '/t.jpg',
        gallery: ['/t.jpg'],
        overview: 'Short',
        description: 'Full desc',
        highlights: ['Sphinx'],
        included: ['Guide'],
        excluded: ['Tips'],
        itinerary: [],
        inquiry_info: null,
        translations: { fr: { title: 'Visite de Gizeh' } },
        is_featured: true,
        is_published: true,
        sort_order: 0,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      });
      expect(tour.price).toBe(120);
      expect(tour.translations).toEqual({ fr: { title: 'Visite de Gizeh' } });

      const pkg = mapPackage({
        id: 'p1',
        slug: 'classic-8d',
        title: 'Classic 8D',
        category: 'Luxury',
        duration: '8 Days',
        duration_days: 8,
        duration_nights: 7,
        price: '2000',
        rating: '5',
        reviews_count: 25,
        badge: null,
        image_url: '/p.jpg',
        gallery: [],
        route: 'Cairo -> Luxor',
        hotels: 'Mena House',
        overview: null,
        description: 'Package desc',
        highlights: ['Pyramids'],
        accommodation: '5-star',
        inclusions: ['Flights'],
        exclusions: [],
        translations: { de: { title: 'Klassisch 8 Tage' } },
        is_featured: true,
        is_published: true,
        sort_order: 1,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
        package_itinerary_days: [
          {
            id: 'day1',
            package_id: 'p1',
            destination_id: null,
            day_number: 1,
            title: 'Day 1 Arrival',
            description: 'Welcome to Cairo',
            meals: 'Dinner',
            accommodation: 'Mena House',
            image_url: 'https://cdn.example.com/day1.jpg',
            translations: { ar: { title: 'اليوم الأول' } },
            created_at: '2026-01-01T00:00:00Z',
          },
        ],
      });
      expect(pkg.dailyItinerary[0].image).toBe('https://cdn.example.com/day1.jpg');
      expect(pkg.dailyItinerary[0].translations).toEqual({ ar: { title: 'اليوم الأول' } });
      expect(pkg.translations).toEqual({ de: { title: 'Klassisch 8 Tage' } });

      const cruise = mapCruise({
        id: 'c1',
        slug: 'dahabiya-1',
        title: 'Nile Dahabiya',
        profile_name: null,
        profile_title: null,
        cruise_type: 'Dahabiya',
        vessel_type: 'Sail',
        route: 'Luxor - Aswan',
        capacity: '12',
        duration: '4 Nights',
        duration_nights: 4,
        price: '1600',
        rating: '4.95',
        reviews_count: 14,
        badge: null,
        image_url: '/c.jpg',
        gallery: [],
        lead: 'Sail the Nile',
        description: 'Luxury cruise',
        highlights: [],
        cabins: null,
        amenities: [],
        ship_info: {},
        itinerary: [],
        translations: { es: { title: 'Crucero por el Nilo' } },
        is_featured: false,
        is_published: true,
        sort_order: 0,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      });
      expect(cruise.translations).toEqual({ es: { title: 'Crucero por el Nilo' } });

      const exp = mapExperience({
        id: 'e1',
        destination_id: null,
        slug: 'balloon',
        title: 'Balloon',
        location: 'Luxor',
        category: 'Air',
        duration: '2h',
        price: '150',
        rating: '5',
        reviews_count: 3,
        badge: null,
        image_url: '/e.jpg',
        gallery: [],
        description: 'Fly at sunrise',
        highlights: [],
        practical_info: {},
        inquiry_cta: null,
        translations: {},
        is_featured: false,
        is_published: true,
        sort_order: 0,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      });
      expect(exp.price).toBe(150);

      const offer = mapSpecialOffer({
        id: 'o1',
        slug: 'winter-20',
        title: 'Winter 20%',
        discount_label: '20% Off',
        description: 'Save big',
        original_price: '2000',
        discounted_price: '1600',
        validity_label: 'Dec 2026',
        image_url: '/o.jpg',
        category: 'Seasonal',
        badge: 'Hot',
        target_type: 'package',
        target_slug: 'classic-8d',
        starts_at: null,
        ends_at: null,
        translations: { ar: { title: 'عرض الشتاء' } },
        is_active: true,
        sort_order: 0,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      });
      expect(offer.discountedPrice).toBe(1600);

      const article = mapJournalArticle({
        id: 'j1',
        slug: 'packing-guide',
        title: 'Packing Guide',
        excerpt: 'What to bring',
        image_url: '/j.jpg',
        category: 'Tips',
        read_time: '4 min',
        published_date: '2026-02-01',
        author_name: 'Editorial',
        author_role: null,
        author_avatar_url: null,
        content: ['Paragraph 1'],
        tags: ['tips'],
        translations: {},
        is_featured: false,
        is_published: true,
        created_at: '2026-02-01T00:00:00Z',
        updated_at: '2026-02-01T00:00:00Z',
      });
      expect(article.content).toEqual(['Paragraph 1']);

      const rev = mapReview({
        id: 'r1',
        author_name: 'Sarah',
        author_location: 'UK',
        author_avatar_url: null,
        rating: 5,
        review_date: '2026-02-10',
        comment: 'Unforgettable journey!',
        entity_type: 'tour',
        entity_slug: 'giza-tour',
        entity_title: 'Giza Tour',
        is_approved: true,
        is_featured: true,
        created_at: '2026-02-10T00:00:00Z',
      });
      expect(rev.author).toBe('Sarah');
      expect(rev.text).toBe('Unforgettable journey!');
    });
  });

  describe('Active Special Offer Discount Calculation', () => {
    it('applies active offer discount and preserves originalPrice', () => {
      const offersMap = new Map<string, SpecialOfferDto>([
        [
          'tour:giza-tour',
          {
            id: 'o1',
            offerSlug: 'giza-promo',
            title: 'Giza Deal',
            discount: '25% Off',
            description: 'Save 25%',
            originalPrice: 200,
            discountedPrice: 150,
            validity: 'Limited',
            image: '/o.jpg',
            category: 'Promo',
            badge: 'Deal',
            slug: 'giza-tour',
            targetType: 'tour',
          },
        ],
      ]);

      const discounted = applyActiveOffer({ slug: 'giza-tour', price: 200 }, 'tour', offersMap);
      expect(discounted.price).toBe(150);
      expect(discounted.originalPrice).toBe(200);
      expect(discounted.discount).toBe('25% Off');
      expect(discounted.offerSlug).toBe('giza-promo');

      const untouched = applyActiveOffer({ slug: 'other-tour', price: 180 }, 'tour', offersMap);
      expect(untouched.price).toBe(180);
      expect(untouched.originalPrice).toBeUndefined();
    });
  });

  describe('Database Error Mapper (dbError.ts)', () => {
    it('maps PostgreSQL codes 23505, 23503, 22P02, 23514, and unknown errors', () => {
      expect(mapDbError({ code: '23505' }, 'ctx').statusCode).toBe(409);
      expect(mapDbError({ code: '23503' }, 'ctx').statusCode).toBe(409);
      expect(mapDbError({ code: '22P02' }, 'ctx').statusCode).toBe(400);
      expect(mapDbError({ code: '23514', message: 'check failed' }, 'ctx').statusCode).toBe(400);
      expect(mapDbError({ code: '99999', message: 'boom' }, 'ctx').statusCode).toBe(500);
      expect(() => throwDbError({ code: '23505' }, 'dup')).toThrow();
    });
  });

  describe('Catalog Cache (catalogCache.ts)', () => {
    beforeEach(() => invalidateCatalogCache());

    it('caches results, coalesces concurrent requests, and invalidates cleanly', async () => {
      const loader = vi.fn(async () => ({ items: [1, 2, 3] }));
      const [a, b] = await Promise.all([
        cachedCatalogQuery('tours:list', loader),
        cachedCatalogQuery('tours:list', loader),
      ]);
      expect(loader).toHaveBeenCalledTimes(1);
      expect(a).toEqual(b);

      const cached = await cachedCatalogQuery('tours:list', loader);
      expect(loader).toHaveBeenCalledTimes(1);
      expect(cached).toEqual({ items: [1, 2, 3] });
      expect(getCatalogCacheStats().entries).toBe(1);

      invalidateCatalogCache();
      expect(getCatalogCacheStats().entries).toBe(0);
    });
  });

  describe('Sanitization Utilities (sanitize.ts)', () => {
    it('strips control characters, sanitizes PostgREST patterns, and blocks unsafe URLs', () => {
      expect(sanitizeSingleLine('Hello\r\n  World\x00')).toBe('Hello World');
      expect(sanitizeMultiline('Line1\r\nLine2\x00')).toBe('Line1\nLine2');
      expect(sanitizePostgrestSearch('Cairo, Luxor (100%)')).toBe('%Cairo Luxor 100\\%%');
      expect(sanitizePostgrestSearch('***(),,,')).toBeNull();

      expect(isSafeUrlOrPath('https://vibesofegypt.com/img.jpg')).toBe(true);
      expect(isSafeUrlOrPath('/images/tours/giza.jpg')).toBe(true);
      expect(isSafeUrlOrPath('//evil.com/x.js')).toBe(false);
      expect(isSafeUrlOrPath('javascript:alert(1)')).toBe(false);
      expect(isSafeUrlOrPath('data:text/html,<script>')).toBe(false);
    });
  });
});
