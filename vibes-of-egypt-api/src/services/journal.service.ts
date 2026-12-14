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
import type { JournalQuery } from '../validators/catalog.validator';
import { ensureRowsTranslatedForLang } from './translation.service';

export async function listJournalArticles(filters: JournalQuery): Promise<JournalArticleDto[]> {
  const lang = resolveRequestedLanguage(filters.lang);
  const cacheKey = `journal:list:${lang}:${filters.category ?? ''}`;

  return cachedCatalogQuery(cacheKey, async () => {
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

    const rows = (data ?? []) as JournalArticleRow[];
    await ensureRowsTranslatedForLang('journal_articles', rows, lang);

    return rows.map(mapJournalArticle);
  });
}

export async function getJournalArticleBySlug(
  slug: string,
  lang: SupportedLanguage = DEFAULT_LANGUAGE
): Promise<JournalArticleDto> {
  return cachedCatalogQuery(`journal:slug:${slug}:${lang}`, async () => {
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

    const row = data as JournalArticleRow;
    await ensureRowsTranslatedForLang('journal_articles', [row], lang);

    return mapJournalArticle(row);
  });
}
