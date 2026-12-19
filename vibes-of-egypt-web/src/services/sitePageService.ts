import { apiGet, USE_MOCK_DATA } from '@/api/client';
import type { SupportedLanguage } from '@/config/languages';

export interface SitePageResponse<TContent, TMedia> {
  slug: string;
  title: string;
  lang: SupportedLanguage;
  content: TContent;
  media: TMedia;
  availableLanguages: SupportedLanguage[];
  updatedAt: string;
}

export async function fetchSitePage<TContent, TMedia>(
  slug: string,
  lang: SupportedLanguage
): Promise<SitePageResponse<TContent, TMedia> | null> {
  if (USE_MOCK_DATA) {
    return null;
  }

  try {
    const res = await apiGet<{ data: SitePageResponse<TContent, TMedia> }>(
      `/pages/${encodeURIComponent(slug)}?lang=${encodeURIComponent(lang)}`
    );
    return res?.data ?? null;
  } catch {
    return null;
  }
}
