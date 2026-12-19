import { DEFAULT_LANGUAGE, isSupportedLanguage, type SupportedLanguage } from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import { AppError } from '../types/api';
import { cachedCatalogQuery } from '../utils/catalogCache';

export interface SitePageDto {
  slug: string;
  title: string;
  lang: SupportedLanguage;
  content: Record<string, unknown>;
  media: Record<string, unknown>;
  availableLanguages: SupportedLanguage[];
  updatedAt: string;
}

interface SitePageRow {
  id: string;
  slug: string;
  title: string;
  content: Record<string, unknown>;
  media: Record<string, unknown>;
  translations: Record<string, Record<string, unknown>> | null;
  is_published: boolean;
  updated_at: string;
}

export async function getSitePageBySlug(
  slug: string,
  requestedLang?: string
): Promise<SitePageDto> {
  const lang: SupportedLanguage = isSupportedLanguage(requestedLang)
    ? requestedLang
    : DEFAULT_LANGUAGE;

  return cachedCatalogQuery(`site_page:${slug}:${lang}`, async () => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('site_pages')
      .select('id, slug, title, content, media, translations, is_published, updated_at')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error) {
      throw new AppError(`Failed to fetch site page: ${error.message}`, 500, 'DATABASE_ERROR');
    }

    if (!data) {
      throw new AppError(`Site page "${slug}" not found`, 404, 'NOT_FOUND');
    }

    const row = data as SitePageRow;
    const translations = row.translations ?? {};
    const localizedContent =
      lang !== DEFAULT_LANGUAGE && translations[lang] && typeof translations[lang] === 'object'
        ? translations[lang]
        : row.content;

    const availableLanguages: SupportedLanguage[] = [DEFAULT_LANGUAGE];
    for (const key of Object.keys(translations)) {
      if (isSupportedLanguage(key) && !availableLanguages.includes(key)) {
        availableLanguages.push(key);
      }
    }

    return {
      slug: row.slug,
      title: row.title,
      lang,
      content: localizedContent,
      media: row.media ?? {},
      availableLanguages,
      updatedAt: row.updated_at,
    };
  });
}
