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
import { cachedCatalogQuery } from '../utils/catalogCache';
import { slimTranslationsForLang } from '../utils/localizePayload';
import type { JournalQuery } from '../validators/catalog.validator';
import type { CatalogReadOptions } from './offer.service';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listJournalArticles(
  filters: JournalQuery,
  options?: CatalogReadOptions
): Promise<JournalArticleDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const cacheKey = `journal:list:raw:${filters.category ?? ''}`;

  const rows = await cachedCatalogQuery(cacheKey, async () => {
    const supabase = getSupabaseClient();

    let query = supabase
      .from('journal_articles')
      .select('*')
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

    return (data ?? []) as JournalArticleRow[];
  });

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('journal_articles', rows, lang);
  }

  const mapped = rows.map(mapJournalArticle);
  return options?.slimTranslations
    ? mapped.map((item) => slimTranslationsForLang(item, lang))
    : mapped;
}

export async function getJournalArticleBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE,
  options?: CatalogReadOptions
): Promise<JournalArticleDto> {
  const row = await cachedCatalogQuery(`journal:slug:${slug}:raw`, async () => {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('journal_articles')
      .select('*')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error) {
      throw new AppError(`Failed to fetch journal article: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!data) {
      throw new AppError(`Journal article "${slug}" not found`, 404, 'NOT_FOUND');
    }

    return data as JournalArticleRow;
  });

  if (lang !== DEFAULT_LANGUAGE) {
    await ensureRowsTranslatedForLang('journal_articles', [row], lang);
  }

  const mapped = mapJournalArticle(row);
  return options?.slimTranslations ? slimTranslationsForLang(mapped, lang) : mapped;
}
