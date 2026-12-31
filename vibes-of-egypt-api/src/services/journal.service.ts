import {
  DEFAULT_LANGUAGE,
  resolveRequestedLanguage,
  type SupportedLanguage,
} from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { mapJournalArticle } from '../mappers/journal.mapper';
import { AppError } from '../types/api';
import type { JournalArticleDto } from '../types/catalog';
import type { JournalArticleRow } from '../types/database';
import { cachedCatalogQuery, peekCachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import {
  JOURNAL_BASE_COLS,
  joinCols,
  normalizeProjectedRow,
  translationSelectFragment,
} from '../utils/supabaseSelect';
import type { JournalQuery } from '../validators/catalog.validator';
import type { CatalogReadOptions } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listJournalArticles(
  filters: JournalQuery,
  options?: CatalogReadOptions
): Promise<JournalArticleDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';
  const cacheKey = `journal:list:${cacheScope}:${filters.category ?? ''}`;
  const selectCols = joinCols(JOURNAL_BASE_COLS, translationSelectFragment(lang, slim));

  const rows = await cachedCatalogQuery(cacheKey, async () => {
    const supabase = getSupabaseClient();

    let query = supabase
      .from('journal_articles')
      .select(selectCols)
      .eq('is_published', true);

    if (filters.category && filters.category.toLowerCase() !== 'all') {
      query = query.ilike('category', `%${filters.category}%`);
    }

    const { data, error } = await query
      .order('published_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(`Failed to fetch journal articles: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    return ((data ?? []) as unknown as JournalArticleRow[]).map((row) =>
      normalizeProjectedRow(row, lang, slim)
    );
  });

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('journal_articles', rows, lang, { nonBlocking: true });
  }

  const mapped = rows.map(mapJournalArticle);
  return slim ? mapped.map((item) => slimTranslationsForLang(item, lang)) : mapped;
}

export async function getJournalArticleBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<JournalArticleDto> {
  const slim = Boolean(options?.slimTranslations);
  const cacheScope = slim ? lang : 'all';

  const warmList =
    peekCachedCatalogQuery<JournalArticleRow[]>(`journal:list:${cacheScope}:`) ??
    peekCachedCatalogQuery<JournalArticleRow[]>('journal:list:all:');
  const warmMatch = warmList?.find((item) => item.slug === slug);

  if (warmMatch) {
    if (lang !== DEFAULT_LANGUAGE) {
      await ensureRowsTranslatedForLang('journal_articles', [warmMatch], lang, { nonBlocking: true });
    }
    const mapped = mapJournalArticle(warmMatch);
    return slim ? slimTranslationsForLang(mapped, lang) : mapped;
  }

  const selectCols = joinCols(JOURNAL_BASE_COLS, translationSelectFragment(lang, slim));
  const row = await cachedCatalogQuery(`journal:slug:${slug}:${cacheScope}`, async () => {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('journal_articles')
      .select(selectCols)
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error) {
      throw new AppError(`Failed to fetch journal article: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!data) {
      throw new AppError(`Journal article "${slug}" not found`, 404, 'NOT_FOUND');
    }

    return normalizeProjectedRow(data as unknown as JournalArticleRow, lang, slim);
  });

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('journal_articles', [row], lang, { nonBlocking: true });
  }

  const mapped = mapJournalArticle(row);
  return slim ? slimTranslationsForLang(mapped, lang) : mapped;
}
