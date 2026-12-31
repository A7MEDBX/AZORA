import {
  DEFAULT_LANGUAGE,
  resolveRequestedLanguage,
  type SupportedLanguage,
} from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapPackage } from '../mappers/package.mapper';
import { AppError } from '../types/api';
import type { PackageDto } from '../types/catalog';
import type { PackageRow } from '../types/database';
import { cachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import {
  DESTINATION_SUMMARY_BASE_COLS,
  PACKAGE_BASE_COLS,
  PACKAGE_ITINERARY_DAY_BASE_COLS,
  joinCols,
  normalizeProjectedRow,
  translationSelectFragment,
} from '../utils/supabaseSelect';
import type { PackagesQuery } from '../validators/catalog.validator';
import { applyActiveOffer, getActiveOffersMap, type CatalogReadOptions } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

function buildPackageListSelect(lang: SupportedLanguage, slim: boolean): string {
  const trFrag = translationSelectFragment(lang, slim);
  const destCols = joinCols(DESTINATION_SUMMARY_BASE_COLS, 'is_published', trFrag);
  return joinCols(
    PACKAGE_BASE_COLS,
    trFrag,
    `package_destinations ( sort_order, destination:destinations (${destCols}) )`
  );
}

function buildPackageDetailSelect(lang: SupportedLanguage, slim: boolean): string {
  const trFrag = translationSelectFragment(lang, slim);
  const destCols = joinCols(DESTINATION_SUMMARY_BASE_COLS, 'is_published', trFrag);
  const dayDestCols = joinCols(DESTINATION_SUMMARY_BASE_COLS, trFrag);
  const dayCols = joinCols(
    PACKAGE_ITINERARY_DAY_BASE_COLS,
    trFrag,
    `destination:destinations (${dayDestCols})`
  );
  return joinCols(
    PACKAGE_BASE_COLS,
    trFrag,
    `package_destinations ( sort_order, destination:destinations (${destCols}) )`,
    `package_itinerary_days ( ${dayCols} )`
  );
}

export async function listPackages(
  filters: PackagesQuery,
  options?: CatalogReadOptions
): Promise<PackageDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';
  const cacheKey = `packages:list:${cacheScope}:${filters.category ?? ''}:${String(filters.featured ?? '')}`;
  const selectCols = buildPackageListSelect(lang, slim);

  const [rows, offersMap] = await Promise.all([
    cachedCatalogQuery(cacheKey, async () => {
      const supabase = getSupabaseClient();

      let query = supabase
        .from('packages')
        .select(selectCols)
        .eq('is_published', true);

      if (filters.category && filters.category.toLowerCase() !== 'all') {
        query = query.ilike('category', `%${filters.category}%`);
      }

      if (filters.featured !== undefined) {
        query = query.eq('is_featured', filters.featured);
      }

      const { data, error } = await query
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) {
        throw new AppError(`Failed to fetch packages: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      return ((data ?? []) as unknown as PackageRow[]).map((row) =>
        normalizeProjectedRow(row, lang, slim)
      );
    }),
    getActiveOffersMap(lang, options),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    void ensureRowsTranslatedForLang('packages', rows, lang, { nonBlocking: true });
  }

  const mapped = rows.map((row) => applyActiveOffer(mapPackage(row), 'package', offersMap));
  return slim ? mapped.map((item) => slimTranslationsForLang(item, lang)) : mapped;
}

export async function getPackageBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<PackageDto> {
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';
  const selectCols = buildPackageDetailSelect(lang, slim);

  const [row, offersMap] = await Promise.all([
    cachedCatalogQuery(`packages:slug:${slug}:${cacheScope}`, async () => {
      const supabase = getSupabaseClient();

      const { data, error } = await supabase
        .from('packages')
        .select(selectCols)
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();

      if (error) {
        throw new AppError(`Failed to fetch package: ${error.message}`, 500, 'DATABASE_ERROR');
      }

      if (!data) {
        throw new AppError(`Package "${slug}" not found`, 404, 'NOT_FOUND');
      }

      return normalizeProjectedRow(data as unknown as PackageRow, lang, slim);
    }),
    getActiveOffersMap(lang, options),
  ]);

  if (lang !== DEFAULT_LANGUAGE) {
    const days = Array.isArray(row.package_itinerary_days) ? row.package_itinerary_days : [];
    await Promise.all([
      ensureRowsTranslatedForLang('packages', [row], lang),
      ensureRowsTranslatedForLang('package_itinerary_days', days, lang),
    ]);
  }

  const mapped = applyActiveOffer(mapPackage(row), 'package', offersMap);
  return slim ? slimTranslationsForLang(mapped, lang) : mapped;
}
