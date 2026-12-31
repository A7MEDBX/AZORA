import type { JournalArticleDto, TranslationsMap } from '../types/catalog';
import type { JournalArticleRow } from '../types/database';

function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function extractJournalGalleryAndTranslations(row: JournalArticleRow): {
  gallery: string[];
  translations: TranslationsMap;
} {
  const rawTranslations = (row.translations ?? {}) as Record<string, unknown>;
  const legacyGallery = Array.isArray(rawTranslations._gallery)
    ? rawTranslations._gallery.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    : [];

  const gallery =
    Array.isArray(row.gallery) && row.gallery.length > 0 ? row.gallery : legacyGallery;

  const cleanTranslations: TranslationsMap = {};
  for (const [k, v] of Object.entries(rawTranslations)) {
    if (k === '_gallery') continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      cleanTranslations[k] = v as Record<string, unknown>;
    }
  }

  return { gallery, translations: cleanTranslations };
}

export function mapJournalArticle(row: JournalArticleRow): JournalArticleDto {
  const content = Array.isArray(row.content)
    ? row.content.map((item) => String(item))
    : [];
  const { gallery, translations } = extractJournalGalleryAndTranslations(row);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    image: row.image_url,
    gallery,
    category: row.category,
    readTime: row.read_time,
    date: formatDisplayDate(row.published_date),
    publishedAt: row.published_date,
    author: row.author_name,
    ...(row.author_role ? { authorRole: row.author_role } : {}),
    ...(row.author_avatar_url ? { authorAvatar: row.author_avatar_url } : {}),
    content,
    tags: Array.isArray(row.tags) ? row.tags : [],
    translations,
    featured: Boolean(row.is_featured),
  };
}
