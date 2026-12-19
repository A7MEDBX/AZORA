import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getSupabaseClient } from '../config/supabase';
import { translateTexts } from '../services/translation.service';

const NON_TRANSLATABLE_KEYS = new Set(['id', 'number', 'ctaHref', 'value']);
const AUTO_TRANSLATE_LANGS = ['de', 'fr', 'es', 'ja', 'ru'] as const;

function collectStrings(node: unknown, out: string[], parentKey?: string): void {
  if (typeof node === 'string') {
    if (!parentKey || !NON_TRANSLATABLE_KEYS.has(parentKey)) {
      out.push(node);
    }
    return;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      collectStrings(item, out, parentKey);
    }
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      collectStrings(val, out, key);
    }
  }
}

function rebuildWithStrings(
  node: unknown,
  translated: string[],
  cursor: { idx: number },
  parentKey?: string
): unknown {
  if (typeof node === 'string') {
    if (!parentKey || !NON_TRANSLATABLE_KEYS.has(parentKey)) {
      const next = translated[cursor.idx] ?? node;
      cursor.idx += 1;
      return next;
    }
    return node;
  }
  if (Array.isArray(node)) {
    return node.map((item) => rebuildWithStrings(item, translated, cursor, parentKey));
  }
  if (node && typeof node === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      result[key] = rebuildWithStrings(val, translated, cursor, key);
    }
    return result;
  }
  return node;
}

async function main(): Promise<void> {
  const aboutModulePath = path.resolve(
    process.cwd(),
    '..',
    'vibes-of-egypt-web',
    'src',
    'data',
    'aboutContent.ts'
  );
  const { ABOUT_CONTENT, ABOUT_MEDIA } = (await import(
    pathToFileURL(aboutModulePath).href
  )) as {
    ABOUT_CONTENT: { en: Record<string, unknown>; ar: Record<string, unknown> };
    ABOUT_MEDIA: Record<string, unknown>;
  };

  const sourceStrings: string[] = [];
  collectStrings(ABOUT_CONTENT.en, sourceStrings);
  console.log(`[seed-about] Collected ${sourceStrings.length} translatable strings from EN About Us.`);

  const translations: Record<string, unknown> = {
    ar: ABOUT_CONTENT.ar,
  };

  for (const lang of AUTO_TRANSLATE_LANGS) {
    console.log(`[seed-about] Translating About Us into "${lang}"...`);
    const translatedStrings = await translateTexts(sourceStrings, 'en', lang);
    const cursor = { idx: 0 };
    translations[lang] = rebuildWithStrings(ABOUT_CONTENT.en, translatedStrings, cursor);
    console.log(`[seed-about] Completed "${lang}" (${translatedStrings.length} strings).`);
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.from('site_pages').upsert(
    {
      slug: 'about',
      title: 'About Vibes of Egypt',
      content: ABOUT_CONTENT.en,
      media: ABOUT_MEDIA,
      translations,
      is_published: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'slug' }
  );

  if (error) {
    throw new Error(`Failed to upsert site_pages/about: ${error.message}`);
  }

  console.log(
    `[seed-about] Saved "about" page to public.site_pages with all 7 languages: en, ${Object.keys(translations).join(', ')}`
  );
}

main().catch((err) => {
  console.error('[seed-about] Fatal error:', err);
  process.exit(1);
});
