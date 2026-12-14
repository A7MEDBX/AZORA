import { describe, it, expect } from 'vitest';
import { createDestinationSchema, updateDestinationSchema } from '../src/validators/admin/destination.validator';
import { createTourSchema } from '../src/validators/admin/tour.validator';
import { createPackageSchema } from '../src/validators/admin/package.validator';
import { createCruiseSchema } from '../src/validators/admin/cruise.validator';
import { createExperienceSchema } from '../src/validators/admin/experience.validator';
import { createOfferSchema, updateOfferSchema } from '../src/validators/admin/offer.validator';
import { createJournalSchema } from '../src/validators/admin/journal.validator';
import { createInquirySchema } from '../src/validators/inquiry.validator';
import { createTripPlanSchema } from '../src/validators/tripPlan.validator';
import { deleteUploadSchema, uploadFolderSchema } from '../src/validators/admin/upload.admin.validator';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

describe('Backend Zod Validators', () => {
  describe('Catalog & Editorial Validators', () => {
    it('validates destination create & update with translations JSONB', () => {
      const res = createDestinationSchema.safeParse({
        slug: 'cairo-giza',
        name: 'Cairo & Giza',
        tagline: 'Where millennia meet modern luxury',
        category: 'Ancient Wonders',
        image: '/images/destinations/cairo-giza.jpg',
        heroImage: '/images/destinations/cairo-giza.jpg',
        startingPrice: 120,
        description: 'Explore the Great Pyramids of Giza and the Grand Egyptian Museum.',
        translations: {
          ar: { name: 'القاهرة والجيزة', tagline: 'أهرامات الجيزة الخالدة' },
          fr: { name: 'Le Caire et Gizeh' },
        },
      });
      expect(res.success).toBe(true);

      const badSlug = createDestinationSchema.safeParse({
        slug: 'Cairo Giza!',
        name: 'Cairo',
        tagline: 'Tag',
        category: 'Cat',
        image: '/a.jpg',
        heroImage: '/a.jpg',
        description: 'Long enough description text.',
      });
      expect(badSlug.success).toBe(false);

      const unknownField = updateDestinationSchema.safeParse({ unknownProp: true });
      expect(unknownField.success).toBe(false);
    });

    it('validates tour schema with strict checks and rating bounds', () => {
      const valid = createTourSchema.safeParse({
        destinationId: VALID_UUID,
        slug: 'giza-pyramids-vip',
        title: 'Giza Pyramids VIP Tour',
        category: 'Daily',
        duration: '8 Hours',
        price: 185,
        rating: 4.9,
        image: '/images/tours/cairo-pyramids-gem.jpg',
        description: 'Private Egyptologist tour through Giza plateau and Sphinx.',
        translations: { de: { title: 'Gizeh Pyramiden VIP-Tour' } },
      });
      expect(valid.success).toBe(true);

      const badRating = createTourSchema.safeParse({
        destinationId: VALID_UUID,
        slug: 'giza-vip',
        title: 'Giza VIP',
        category: 'Daily',
        duration: '8h',
        price: 100,
        rating: 6,
        image: '/a.jpg',
        description: 'Valid description over ten chars.',
      });
      expect(badRating.success).toBe(false);
    });

    it('validates package schema with destinations, itinerary days, imageUrl & day translations', () => {
      const valid = createPackageSchema.safeParse({
        slug: 'royal-nile-8-days',
        title: 'Royal Nile 8-Day Expedition',
        duration: '8 Days / 7 Nights',
        durationDays: 8,
        durationNights: 7,
        price: 2400,
        image: '/images/destinations/luxor.jpg',
        route: 'Cairo -> Luxor -> Aswan',
        description: 'A curated multi-day luxury Egypt package with Nile cruise.',
        translations: { ar: { title: 'رحلة النيل الملكية' } },
        packageDestinations: [{ destinationId: VALID_UUID, displayOrder: 1 }],
        packageItineraryDays: [
          {
            dayNumber: 1,
            title: 'Arrival in Cairo',
            description: 'VIP airport meet and private transfer to Mena House.',
            imageUrl: 'https://res.cloudinary.com/demo/image/upload/day1.jpg',
            meals: 'Dinner',
            accommodation: 'Marriott Mena House',
            translations: { ar: { title: 'الوصول إلى القاهرة' } },
          },
        ],
      });
      expect(valid.success).toBe(true);
    });

    it('validates cruise, experience, journal, and offer schemas', () => {
      expect(
        createCruiseSchema.safeParse({
          slug: 'sanctuary-sun-boat',
          title: 'Sanctuary Sun Boat IV',
          cruiseType: 'Luxury Nile Cruise',
          vesselType: '5-Star Cruiser',
          route: 'Luxor to Aswan',
          capacity: '40 Suites',
          duration: '5 Days / 4 Nights',
          durationNights: 4,
          price: 1950,
          image: '/images/destinations/aswan.jpg',
          description: 'Sail between Luxor and Aswan aboard a boutique luxury vessel.',
          translations: { fr: { title: 'Croisière sur le Nil' } },
        }).success
      ).toBe(true);

      expect(
        createExperienceSchema.safeParse({
          slug: 'luxor-sunrise-balloon',
          title: 'Sunrise Hot Air Balloon',
          location: 'West Bank, Luxor',
          category: 'Adventure',
          duration: '2 Hours',
          price: 145,
          image: '/images/destinations/luxor.jpg',
          description: 'Drift peacefully over the Valley of the Kings at sunrise.',
        }).success
      ).toBe(true);

      expect(
        createJournalSchema.safeParse({
          slug: 'best-time-visit-egypt',
          title: 'Best Time to Visit Egypt',
          excerpt: 'A seasonal guide to Egypt weather, temples, and Red Sea diving.',
          image: '/images/destinations/cairo-giza.jpg',
          category: 'Travel Tips',
          readTime: '6 min read',
          author: 'Dr. Amira Hassan',
          content: ['October through April offers the most comfortable sightseeing temperatures.'],
          translations: { ar: { title: 'أفضل وقت لزيارة مصر' } },
        }).success
      ).toBe(true);

      // Offer: discountedPrice > originalPrice must fail
      expect(
        createOfferSchema.safeParse({
          slug: 'summer-deal',
          title: 'Summer Privilege',
          discount: '20% Off',
          description: 'Exclusive summer savings on private tours.',
          originalPrice: 500,
          discountedPrice: 600,
          image: '/a.jpg',
          category: 'Seasonal',
          targetType: 'tour',
          targetId: VALID_UUID,
        }).success
      ).toBe(false);

      // Offer update: targetType without targetId must fail
      expect(updateOfferSchema.safeParse({ targetType: 'tour' }).success).toBe(false);
    });
  });

  describe('Inquiry & Trip Plan Validators', () => {
    it('validates inquiry payloads and rejects invalid emails', () => {
      const ok = createInquirySchema.safeParse({
        fullName: 'Layla Mansour',
        email: 'layla@example.com',
        message: 'We would like to book a private Giza and Saqqara tour for 4 guests.',
        inquiryType: 'tour',
      });
      expect(ok.success).toBe(true);

      const bad = createInquirySchema.safeParse({
        fullName: 'A',
        email: 'not-an-email',
        message: 'hi',
      });
      expect(bad.success).toBe(false);
    });

    it('validates dual-mode trip plans (custom & specific) and enforces date order', () => {
      const specific = createTripPlanSchema.safeParse({
        fullName: 'Omar Farid',
        email: 'omar@example.com',
        travelStartDate: '2026-10-10',
        travelEndDate: '2026-10-18',
        adultsCount: 2,
        childrenCount: 1,
        request_mode: 'specific',
        target_type: 'package',
        target_slug: 'royal-nile-8-days',
        target_title: 'Royal Nile 8-Day Expedition',
      });
      expect(specific.success).toBe(true);

      const custom = createTripPlanSchema.safeParse({
        fullName: 'Elena Rossi',
        email: 'elena@example.com',
        adultsCount: 2,
        request_mode: 'custom',
        preferredDestinations: ['cairo-giza', 'luxor'],
      });
      expect(custom.success).toBe(true);

      const badDates = createTripPlanSchema.safeParse({
        fullName: 'Bad Dates',
        email: 'bad@example.com',
        travelStartDate: '2026-10-20',
        travelEndDate: '2026-10-10',
        adultsCount: 2,
      });
      expect(badDates.success).toBe(false);
    });
  });

  describe('Upload & Media Validators', () => {
    it('accepts allowed folders and rejects path traversal on delete', () => {
      expect(uploadFolderSchema.parse('tours')).toBe('tours');
      expect(uploadFolderSchema.parse(undefined)).toBe('general');

      expect(deleteUploadSchema.safeParse({ path: 'vibes-of-egypt/tours/abc123' }).success).toBe(true);
      expect(deleteUploadSchema.safeParse({ path: 'tours/abc123' }).success).toBe(true);
      expect(deleteUploadSchema.safeParse({ path: '../secret/file' }).success).toBe(false);
      expect(deleteUploadSchema.safeParse({ path: '/etc/passwd' }).success).toBe(false);
      expect(deleteUploadSchema.safeParse({ path: 'unknown-folder/file' }).success).toBe(false);
    });
  });
});
