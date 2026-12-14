import fs from 'node:fs/promises';
import path from 'node:path';
import { getSupabaseClient } from '../../config/supabase';
import { invalidateCatalogCache } from '../../utils/catalogCache';
import type { CloudinaryMediaMap, CuratedCatalogPayload } from './types';

const DATA_DIR = path.resolve(__dirname, '../../../data');
const CURATED_PATH = path.join(DATA_DIR, 'curated-catalog.json');
const MEDIA_MAP_PATH = path.join(DATA_DIR, 'cloudinary-media-map.json');

function resolveUrl(mediaMap: CloudinaryMediaMap, key: string, ctx: string): string {
  const entry = mediaMap[key];
  if (!entry || !entry.secureUrl.startsWith('https://res.cloudinary.com/')) {
    throw new Error(
      `[catalog:seed] Missing or invalid Cloudinary URL for key "${key}" (${ctx}). Run npm run catalog:media first.`
    );
  }
  return entry.secureUrl;
}

function resolveGallery(
  mediaMap: CloudinaryMediaMap,
  keys: string[],
  minCount: number,
  ctx: string
): string[] {
  const urls = keys.map((k) => resolveUrl(mediaMap, k, ctx));
  const unique = Array.from(new Set(urls));
  if (unique.length !== urls.length) {
    throw new Error(`[catalog:seed] Duplicate Cloudinary URL detected inside gallery for ${ctx}`);
  }
  if (unique.length < minCount) {
    throw new Error(
      `[catalog:seed] Gallery for ${ctx} has ${unique.length} images (minimum required: ${minCount})`
    );
  }
  return unique;
}

async function run(): Promise<void> {
  const publishMode = process.argv.includes('--publish');
  const statusLabel = publishMode ? 'published' : 'draft';
  console.log(
    `[catalog:seed] Starting non-destructive idempotent Supabase seeding (mode: ${statusLabel.toUpperCase()})...`
  );

  const catalog = JSON.parse(await fs.readFile(CURATED_PATH, 'utf8')) as CuratedCatalogPayload;
  const mediaMap = JSON.parse(await fs.readFile(MEDIA_MAP_PATH, 'utf8')) as CloudinaryMediaMap;
  const supabase = getSupabaseClient();

  // 1. DESTINATIONS
  const destinationIdBySlug = new Map<string, string>();
  for (const d of catalog.destinations) {
    const imageUrl = resolveUrl(mediaMap, d.coverPhotoKey, `destination:${d.slug}`);
    const heroImageUrl = resolveUrl(mediaMap, d.heroPhotoKey, `destination:${d.slug}:hero`);
    const gallery = resolveGallery(mediaMap, d.galleryPhotoKeys, 4, `destination:${d.slug}`);

    const { data, error } = await supabase
      .from('destinations')
      .upsert(
        {
          slug: d.slug,
          name: d.name,
          arabic_name: d.arabicName,
          tagline: d.tagline,
          category: d.category,
          image_url: imageUrl,
          hero_image_url: heroImageUrl,
          starting_price: d.startingPrice,
          short_description: d.shortDescription,
          description: d.description,
          highlights: d.highlights,
          gallery,
          best_time_to_visit: d.bestTimeToVisit,
          practical_info: d.practicalInfo,
          translations: d.translations,
          is_featured: d.featured,
          is_published: publishMode,
          sort_order: d.displayOrder,
        },
        { onConflict: 'slug' }
      )
      .select('id, slug')
      .single();

    if (error || !data) {
      throw new Error(`Failed upserting destination "${d.slug}": ${error?.message ?? 'unknown'}`);
    }
    destinationIdBySlug.set(data.slug as string, data.id as string);
  }

  // 2. TOURS
  const tourSlugSet = new Set<string>();
  for (const t of catalog.tours) {
    const destId = destinationIdBySlug.get(t.destinationSlug);
    if (!destId) throw new Error(`Missing destination UUID for tour "${t.slug}"`);

    const imageUrl = resolveUrl(mediaMap, t.coverPhotoKey, `tour:${t.slug}`);
    const gallery = resolveGallery(mediaMap, t.galleryPhotoKeys, 3, `tour:${t.slug}`);

    const { error } = await supabase.from('tours').upsert(
      {
        destination_id: destId,
        slug: t.slug,
        title: t.title,
        subheadline: t.subheadline,
        category: t.category,
        city: t.city,
        duration: t.duration,
        price: t.price,
        rating: t.rating,
        reviews_count: t.reviewsCount,
        badge: t.badge ?? null,
        image_url: imageUrl,
        gallery,
        overview: t.overview,
        description: t.description,
        highlights: t.highlights,
        included: t.included,
        excluded: t.excluded,
        itinerary: t.itinerary,
        inquiry_info: t.inquiryInfo,
        translations: t.translations,
        is_featured: t.featured,
        is_published: publishMode,
        sort_order: t.displayOrder,
      },
      { onConflict: 'slug' }
    );

    if (error) throw new Error(`Failed upserting tour "${t.slug}": ${error.message}`);
    tourSlugSet.add(t.slug);
  }

  // 3. CRUISES
  const cruiseSlugSet = new Set<string>();
  for (const c of catalog.cruises) {
    const imageUrl = resolveUrl(mediaMap, c.coverPhotoKey, `cruise:${c.slug}`);
    const gallery = resolveGallery(mediaMap, c.galleryPhotoKeys, 4, `cruise:${c.slug}`);

    const { error } = await supabase.from('cruises').upsert(
      {
        slug: c.slug,
        title: c.title,
        profile_name: c.profileName,
        profile_title: c.profileTitle,
        cruise_type: c.cruiseType,
        vessel_type: c.vesselType,
        route: c.route,
        capacity: c.capacity,
        duration: c.duration,
        duration_nights: c.durationNights,
        price: c.price,
        rating: c.rating,
        reviews_count: c.reviewsCount,
        badge: c.badge ?? null,
        image_url: imageUrl,
        gallery,
        lead: c.lead,
        description: c.description,
        highlights: c.highlights,
        cabins: c.cabins,
        amenities: c.amenities,
        ship_info: c.shipInfo,
        itinerary: c.itinerary,
        translations: c.translations,
        is_featured: c.featured,
        is_published: publishMode,
        sort_order: c.displayOrder,
      },
      { onConflict: 'slug' }
    );

    if (error) throw new Error(`Failed upserting cruise "${c.slug}": ${error.message}`);
    cruiseSlugSet.add(c.slug);
  }

  // 4. EXPERIENCES
  const experienceSlugSet = new Set<string>();
  for (const e of catalog.experiences) {
    const destId = destinationIdBySlug.get(e.destinationSlug) ?? null;
    const imageUrl = resolveUrl(mediaMap, e.coverPhotoKey, `experience:${e.slug}`);
    const gallery = resolveGallery(mediaMap, e.galleryPhotoKeys, 3, `experience:${e.slug}`);

    const { error } = await supabase.from('experiences').upsert(
      {
        destination_id: destId,
        slug: e.slug,
        title: e.title,
        location: e.location,
        category: e.category,
        duration: e.duration,
        price: e.price,
        rating: e.rating,
        reviews_count: e.reviewsCount,
        badge: e.badge ?? null,
        image_url: imageUrl,
        gallery,
        description: e.description,
        highlights: e.highlights,
        practical_info: e.practicalInfo,
        inquiry_cta: e.inquiryCta,
        translations: e.translations,
        is_featured: e.featured,
        is_published: publishMode,
        sort_order: e.displayOrder,
      },
      { onConflict: 'slug' }
    );

    if (error) throw new Error(`Failed upserting experience "${e.slug}": ${error.message}`);
    experienceSlugSet.add(e.slug);
  }

  // 5. JOURNAL ARTICLES
  for (const j of catalog.journalArticles) {
    const imageUrl = resolveUrl(mediaMap, j.coverPhotoKey, `journal:${j.slug}`);

    const { error } = await supabase.from('journal_articles').upsert(
      {
        slug: j.slug,
        title: j.title,
        excerpt: j.excerpt,
        image_url: imageUrl,
        category: j.category,
        read_time: j.readTime,
        published_date: j.publishedAt,
        author_name: j.author,
        author_role: j.authorRole,
        author_avatar_url: null,
        content: j.content,
        tags: j.tags,
        translations: j.translations,
        is_featured: j.featured,
        is_published: publishMode,
      },
      { onConflict: 'slug' }
    );

    if (error) throw new Error(`Failed upserting journal article "${j.slug}": ${error.message}`);
  }

  // 6. PACKAGES + package_destinations + package_itinerary_days
  const packageSlugSet = new Set<string>();
  let totalItineraryDaysUpserted = 0;

  for (const p of catalog.packages) {
    const imageUrl = resolveUrl(mediaMap, p.coverPhotoKey, `package:${p.slug}`);
    const gallery = resolveGallery(mediaMap, p.galleryPhotoKeys, 4, `package:${p.slug}`);

    const { data: pkgRow, error: pkgErr } = await supabase
      .from('packages')
      .upsert(
        {
          slug: p.slug,
          title: p.title,
          category: p.category,
          duration: p.duration,
          duration_days: p.durationDays,
          duration_nights: p.durationNights,
          price: p.price,
          rating: p.rating,
          reviews_count: p.reviewsCount,
          badge: p.badge ?? null,
          image_url: imageUrl,
          gallery,
          route: p.route,
          hotels: p.hotels,
          overview: p.overview,
          description: p.description,
          highlights: p.highlights,
          accommodation: p.accommodation,
          inclusions: p.inclusions,
          exclusions: p.exclusions,
          translations: p.translations,
          is_featured: p.featured,
          is_published: publishMode,
          sort_order: p.displayOrder,
        },
        { onConflict: 'slug' }
      )
      .select('id')
      .single();

    if (pkgErr || !pkgRow) {
      throw new Error(`Failed upserting package "${p.slug}": ${pkgErr?.message ?? 'unknown'}`);
    }

    const packageId = pkgRow.id as string;
    packageSlugSet.add(p.slug);

    // Sync package_destinations idempotently
    const { error: delDestErr } = await supabase
      .from('package_destinations')
      .delete()
      .eq('package_id', packageId);
    if (delDestErr) throw new Error(`Failed clearing package_destinations: ${delDestErr.message}`);

    const destLinks = p.destinationSlugs.map((ds, idx) => {
      const destId = destinationIdBySlug.get(ds);
      if (!destId) throw new Error(`Missing destination "${ds}" for package "${p.slug}"`);
      return {
        package_id: packageId,
        destination_id: destId,
        sort_order: idx,
      };
    });
    if (destLinks.length > 0) {
      const { error: insDestErr } = await supabase.from('package_destinations').insert(destLinks);
      if (insDestErr) throw new Error(`Failed inserting package_destinations: ${insDestErr.message}`);
    }

    // Sync package_itinerary_days idempotently
    const { error: delDayErr } = await supabase
      .from('package_itinerary_days')
      .delete()
      .eq('package_id', packageId);
    if (delDayErr) throw new Error(`Failed clearing package_itinerary_days: ${delDayErr.message}`);

    const dayRows = p.itineraryDays.map((day) => ({
      package_id: packageId,
      destination_id: destinationIdBySlug.get(day.destinationSlug) ?? null,
      day_number: day.dayNumber,
      title: day.title,
      description: day.description,
      meals: day.meals,
      accommodation: day.accommodation || day.overnightLocation,
      image_url: resolveUrl(mediaMap, day.photoKey, `package:${p.slug}:day${day.dayNumber}`),
      translations: day.translations,
    }));

    if (dayRows.length > 0) {
      const { error: insDayErr } = await supabase.from('package_itinerary_days').insert(dayRows);
      if (insDayErr) {
        throw new Error(
          `Failed inserting package_itinerary_days for "${p.slug}": ${insDayErr.message}`
        );
      }
      totalItineraryDaysUpserted += dayRows.length;
    }
  }

  // 7. SPECIAL OFFERS (polymorphically linked to upserted slugs)
  for (const o of catalog.specialOffers) {
    const validTarget =
      (o.targetType === 'tour' && tourSlugSet.has(o.targetSlug)) ||
      (o.targetType === 'package' && packageSlugSet.has(o.targetSlug)) ||
      (o.targetType === 'cruise' && cruiseSlugSet.has(o.targetSlug)) ||
      (o.targetType === 'experience' && experienceSlugSet.has(o.targetSlug));

    if (!validTarget) {
      throw new Error(`Offer "${o.slug}" target ${o.targetType}:${o.targetSlug} was not upserted`);
    }

    const imageUrl = resolveUrl(mediaMap, o.coverPhotoKey, `offer:${o.slug}`);

    const { error } = await supabase.from('special_offers').upsert(
      {
        slug: o.slug,
        title: o.title,
        discount_label: o.discount,
        description: o.description,
        original_price: o.originalPrice,
        discounted_price: o.discountedPrice,
        validity_label: o.validity,
        image_url: imageUrl,
        category: o.category,
        badge: o.badge ?? null,
        target_type: o.targetType,
        target_slug: o.targetSlug,
        starts_at: o.startsAt,
        ends_at: o.endsAt,
        translations: o.translations,
        is_active: publishMode ? o.isActive : false,
        sort_order: o.displayOrder,
      },
      { onConflict: 'slug' }
    );

    if (error) throw new Error(`Failed upserting special offer "${o.slug}": ${error.message}`);
  }

  invalidateCatalogCache();

  const avgGallery = (arr: { galleryPhotoKeys: string[] }[]) =>
    Number((arr.reduce((sum, x) => sum + x.galleryPhotoKeys.length, 0) / arr.length).toFixed(2));

  console.log(`\n[catalog:seed] Seeding completed cleanly (status=${statusLabel}):`);
  console.table([
    { table: 'destinations', upserted: catalog.destinations.length, avg_gallery_photos: avgGallery(catalog.destinations) },
    { table: 'tours', upserted: catalog.tours.length, avg_gallery_photos: avgGallery(catalog.tours) },
    { table: 'packages', upserted: catalog.packages.length, avg_gallery_photos: avgGallery(catalog.packages) },
    { table: 'package_itinerary_days', upserted: totalItineraryDaysUpserted, avg_gallery_photos: 1 },
    { table: 'cruises', upserted: catalog.cruises.length, avg_gallery_photos: avgGallery(catalog.cruises) },
    { table: 'experiences', upserted: catalog.experiences.length, avg_gallery_photos: avgGallery(catalog.experiences) },
    { table: 'special_offers', upserted: catalog.specialOffers.length, avg_gallery_photos: 0 },
    { table: 'journal_articles', upserted: catalog.journalArticles.length, avg_gallery_photos: 0 },
  ]);
  console.log(
    `[catalog:seed] Unique Cloudinary images referenced: ${Object.keys(mediaMap).length}`
  );
}

run().catch((err: unknown) => {
  console.error('[catalog:seed] Fatal error:', err);
  process.exit(1);
});
