import { env } from '../config/env';
import {
  DEFAULT_LANGUAGE,
  TARGET_LANGUAGES,
  isSupportedLanguage,
  type SupportedLanguage,
} from '../config/languages';
import { getSupabaseClient } from '../config/supabase';
import type { TranslationsMap } from '../types/database';
import { trackBackgroundTask } from '../utils/backgroundTasks';
import { invalidateCatalogCacheByPrefix } from '../utils/catalogCache';
import { logger } from '../utils/logger';

const TABLE_CACHE_PREFIXES: Record<TranslatableTable, string[]> = {
  destinations: ['destinations:', 'home:', 'search:', 'tours:', 'experiences:', 'packages:'],
  tours: ['tours:', 'home:', 'search:'],
  packages: ['packages:', 'home:', 'search:'],
  package_itinerary_days: ['packages:', 'home:', 'search:'],
  cruises: ['cruises:', 'home:', 'search:'],
  experiences: ['experiences:', 'home:', 'search:'],
  special_offers: ['offers:', 'home:', 'search:', 'tours:', 'packages:', 'cruises:', 'experiences:', 'destinations:'],
  journal_articles: ['journal:', 'home:', 'search:'],
};

export type TranslatableTable =
  | 'destinations'
  | 'tours'
  | 'packages'
  | 'package_itinerary_days'
  | 'cruises'
  | 'experiences'
  | 'special_offers'
  | 'journal_articles';

export interface TranslationProvider {
  readonly name: string;
  translateBatch(texts: string[], sourceLang: string, targetLang: string): Promise<string[]>;
}

const DEEPL_LANG_MAP: Record<string, string> = {
  en: 'EN',
  ar: 'AR',
  de: 'DE',
  fr: 'FR',
  es: 'ES',
  ja: 'JA',
  ru: 'RU',
};

const MAX_CACHE_ENTRIES = 25_000;
const textTranslationCache = new Map<string, string>();
const inFlightRowTranslations = new Map<string, Promise<TranslationsMap>>();

let overrideProviderForTests: TranslationProvider | null = null;
let cachedAutoProvider: TranslationProvider | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getCacheKey(sourceLang: string, targetLang: string, text: string): string {
  return `${sourceLang}:${targetLang}:${text}`;
}

function setCacheEntry(key: string, value: string): void {
  if (textTranslationCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = textTranslationCache.keys().next().value;
    if (oldest !== undefined) {
      textTranslationCache.delete(oldest);
    }
  }
  textTranslationCache.set(key, value);
}

/**
 * Protects template placeholders (`{{name}}`, `{count}`, `%s`), URLs, and emails
 * before sending strings to an external translation API, then restores them verbatim.
 */
function protectTokens(text: string): { masked: string; tokens: string[] } {
  const tokens: string[] = [];
  const pattern =
    /(\{\{[^}]+\}\}|\{[a-zA-Z0-9_]+\}|%[sd]|https?:\/\/[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

  const masked = text.replace(pattern, (match) => {
    const idx = tokens.push(match) - 1;
    return `VOETOK${idx}X`;
  });

  return { masked, tokens };
}

function restoreTokens(text: string, tokens: string[]): string {
  if (tokens.length === 0) return text;
  return text.replace(/VOETOK\s*(\d+)\s*X/gi, (_full, rawIdx: string) => {
    const idx = Number.parseInt(rawIdx, 10);
    return tokens[idx] ?? _full;
  });
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxRetries = 3
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15_000);
      try {
        const res = await fetch(url, { ...init, signal: controller.signal });
        if (res.status === 429 || res.status >= 500) {
          if (attempt < maxRetries) {
            const delayMs = res.status === 429 ? 1500 * Math.pow(2, attempt) : 500 * Math.pow(2, attempt);
            await sleep(delayMs);
            continue;
          }
        }
        return res;
      } finally {
        clearTimeout(timeout);
      }
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await sleep(500 * Math.pow(2, attempt));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Translation request failed');
}

// ============================================================================
// Provider 1: DeepL REST API (Free & Pro)
// ============================================================================
class DeepLProvider implements TranslationProvider {
  public readonly name = 'deepl';
  private readonly apiKey: string;
  private readonly endpoint: string;

  constructor(apiKey: string, customUrl?: string) {
    this.apiKey = apiKey;
    if (customUrl && customUrl.trim().length > 0) {
      this.endpoint = customUrl.trim();
    } else {
      this.endpoint = apiKey.endsWith(':fx')
        ? 'https://api-free.deepl.com/v2/translate'
        : 'https://api.deepl.com/v2/translate';
    }
  }

  async translateBatch(texts: string[], sourceLang: string, targetLang: string): Promise<string[]> {
    const out: string[] = [];
    const chunkSize = 40;
    const sl = DEEPL_LANG_MAP[sourceLang.toLowerCase()] ?? sourceLang.toUpperCase();
    const tl = DEEPL_LANG_MAP[targetLang.toLowerCase()] ?? targetLang.toUpperCase();

    for (let i = 0; i < texts.length; i += chunkSize) {
      const chunk = texts.slice(i, i + chunkSize);
      const res = await fetchWithRetry(this.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `DeepL-Auth-Key ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: chunk,
          source_lang: sl,
          target_lang: tl,
        }),
      });

      if (!res.ok) {
        throw new Error(`DeepL API error ${res.status}`);
      }

      const json = (await res.json()) as { translations?: Array<{ text: string }> };
      if (!Array.isArray(json.translations) || json.translations.length !== chunk.length) {
        throw new Error('DeepL API returned unexpected translation count');
      }
      for (const item of json.translations) {
        out.push(item.text);
      }
    }

    return out;
  }
}

// ============================================================================
// Provider 2: Google Cloud Translation v2 REST API
// ============================================================================
class GoogleCloudTranslateProvider implements TranslationProvider {
  public readonly name = 'google-cloud';
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async translateBatch(texts: string[], sourceLang: string, targetLang: string): Promise<string[]> {
    const out: string[] = [];
    const chunkSize = 50;
    const endpoint = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(this.apiKey)}`;

    for (let i = 0; i < texts.length; i += chunkSize) {
      const chunk = texts.slice(i, i + chunkSize);
      const res = await fetchWithRetry(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: chunk,
          source: sourceLang.toLowerCase(),
          target: targetLang.toLowerCase(),
          format: 'text',
        }),
      });

      if (!res.ok) {
        throw new Error(`Google Cloud Translate error ${res.status}`);
      }

      const json = (await res.json()) as {
        data?: { translations?: Array<{ translatedText: string }> };
      };
      const items = json.data?.translations;
      if (!Array.isArray(items) || items.length !== chunk.length) {
        throw new Error('Google Cloud Translate returned unexpected translation count');
      }
      for (const item of items) {
        out.push(item.translatedText);
      }
    }

    return out;
  }
}

// ============================================================================
// Provider 3: LibreTranslate (Self-Hosted or Managed)
// ============================================================================
class LibreTranslateProvider implements TranslationProvider {
  public readonly name = 'libretranslate';
  private readonly baseUrl: string;
  private readonly apiKey?: string;

  constructor(url: string, apiKey?: string) {
    this.baseUrl = url.replace(/\/+$/, '');
    this.apiKey = apiKey?.trim() || undefined;
  }

  async translateBatch(texts: string[], sourceLang: string, targetLang: string): Promise<string[]> {
    const endpoint = this.baseUrl.endsWith('/translate')
      ? this.baseUrl
      : `${this.baseUrl}/translate`;
    const results: string[] = [];

    for (const text of texts) {
      const res = await fetchWithRetry(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: text,
          source: sourceLang.toLowerCase(),
          target: targetLang.toLowerCase(),
          format: 'text',
          ...(this.apiKey ? { api_key: this.apiKey } : {}),
        }),
      });

      if (!res.ok) {
        throw new Error(`LibreTranslate error ${res.status}`);
      }

      const json = (await res.json()) as { translatedText?: string };
      results.push(typeof json.translatedText === 'string' ? json.translatedText : text);
      await sleep(80);
    }

    return results;
  }
}

// ============================================================================
// Provider 4: Zero-Config Fallback (Google GTX -> SimplyTranslate -> MyMemory)
// ============================================================================
class GoogleFreeTranslateProvider implements TranslationProvider {
  public readonly name = 'zero-config-fallback';
  private requestQueue: Promise<unknown> = Promise.resolve();
  private lastRequestAt = 0;
  private googleBlockedUntil = 0;
  private simplyBlockedUntil = 0;

  private enqueue<T>(fn: () => Promise<T>, minGapMs = 240): Promise<T> {
    const run = this.requestQueue.then(async () => {
      const now = Date.now();
      const waitMs = Math.max(0, minGapMs - (now - this.lastRequestAt));
      if (waitMs > 0) await sleep(waitMs);
      this.lastRequestAt = Date.now();
      return fn();
    });
    this.requestQueue = run.catch(() => undefined);
    return run;
  }

  private async translateSingleGoogle(
    text: string,
    sourceLang: string,
    targetLang: string
  ): Promise<string> {
    return this.enqueue(async () => {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sourceLang
      )}&tl=${encodeURIComponent(targetLang)}&dt=t`;
      const body = new URLSearchParams({ q: text }).toString();
      const res = await fetchWithRetry(
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
          },
          body,
        },
        1
      );

      if (res.status === 429 || res.status === 403) {
        this.googleBlockedUntil = Date.now() + 180_000;
        throw new Error(`Google fallback translate HTTP ${res.status}`);
      }
      if (!res.ok) {
        throw new Error(`Google fallback translate HTTP ${res.status}`);
      }

      const payload = (await res.json()) as unknown[];
      const segments = Array.isArray(payload?.[0]) ? (payload[0] as unknown[]) : [];
      const joined = segments
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
        .join('');

      return joined.trim() || text;
    }, 300);
  }

  private async translateSingleSimply(
    text: string,
    sourceLang: string,
    targetLang: string
  ): Promise<string> {
    return this.enqueue(async () => {
      const res = await fetchWithRetry(
        'https://simplytranslate.org/api/translate/',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
          },
          body: new URLSearchParams({
            engine: 'iciba',
            from: sourceLang.toLowerCase(),
            to: targetLang.toLowerCase(),
            text,
          }).toString(),
        },
        2
      );

      if (res.status === 429 || res.status === 403) {
        this.simplyBlockedUntil = Date.now() + 120_000;
        throw new Error(`SimplyTranslate HTTP ${res.status}`);
      }
      if (!res.ok) {
        throw new Error(`SimplyTranslate HTTP ${res.status}`);
      }

      const json = (await res.json()) as { translated_text?: string };
      const translated = typeof json.translated_text === 'string' ? json.translated_text.trim() : '';
      if (!translated) {
        throw new Error('SimplyTranslate returned empty translation');
      }
      return translated;
    }, 220);
  }

  private splitForMyMemory(text: string, maxLen = 440): string[] {
    if (text.length <= maxLen) return [text];
    const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
    const parts: string[] = [];
    let current = '';
    for (const sentence of sentences) {
      if (current.length > 0 && current.length + sentence.length > maxLen) {
        parts.push(current.trim());
        current = '';
      }
      if (sentence.length > maxLen) {
        for (let i = 0; i < sentence.length; i += maxLen) {
          parts.push(sentence.slice(i, i + maxLen).trim());
        }
      } else {
        current += sentence;
      }
    }
    if (current.trim()) parts.push(current.trim());
    return parts.filter(Boolean);
  }

  private async translateViaMyMemory(
    text: string,
    sourceLang: string,
    targetLang: string
  ): Promise<string> {
    const pieces = this.splitForMyMemory(text);
    const out: string[] = [];
    for (const piece of pieces) {
      const translatedPiece = await this.enqueue(async () => {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          piece
        )}&langpair=${encodeURIComponent(sourceLang)}|${encodeURIComponent(
          targetLang
        )}&de=concierge@vibesofegypt.com`;
        const res = await fetchWithRetry(url, { method: 'GET' }, 1);
        if (!res.ok) {
          throw new Error(`MyMemory HTTP ${res.status}`);
        }
        const json = (await res.json()) as {
          responseStatus?: number;
          responseData?: { translatedText?: string };
        };
        if (json.responseStatus && json.responseStatus >= 400) {
          throw new Error(`MyMemory API status ${json.responseStatus}`);
        }
        const translated = json.responseData?.translatedText?.trim();
        if (!translated || translated.toUpperCase().includes('MYMEMORY WARNING')) {
          throw new Error('MyMemory quota limit reached');
        }
        return translated;
      }, 160);
      out.push(translatedPiece);
    }
    return out.join(' ').trim() || text;
  }

  private async translateCombined(
    combined: string,
    sourceLang: string,
    targetLang: string
  ): Promise<string> {
    if (Date.now() >= this.googleBlockedUntil) {
      try {
        return await this.translateSingleGoogle(combined, sourceLang, targetLang);
      } catch {
        // Fall through to SimplyTranslate
      }
    }
    if (Date.now() >= this.simplyBlockedUntil) {
      try {
        return await this.translateSingleSimply(combined, sourceLang, targetLang);
      } catch {
        // Fall through to MyMemory
      }
    }
    return this.translateViaMyMemory(combined, sourceLang, targetLang);
  }

  async translateBatch(texts: string[], sourceLang: string, targetLang: string): Promise<string[]> {
    if (texts.length === 0) return [];
    if (texts.length === 1) {
      return [await this.translateCombined(texts[0], sourceLang, targetLang)];
    }

    // Group into character-budgeted chunks joined by unique sentinel lines
    const MAX_CHUNK_CHARS = 3200;
    const chunks: string[][] = [];
    let current: string[] = [];
    let currentChars = 0;

    for (const item of texts) {
      if (current.length > 0 && currentChars + item.length + 24 > MAX_CHUNK_CHARS) {
        chunks.push(current);
        current = [];
        currentChars = 0;
      }
      current.push(item);
      currentChars += item.length + 24;
    }
    if (current.length > 0) chunks.push(current);

    const results: string[] = [];

    for (const chunk of chunks) {
      if (chunk.length === 1) {
        results.push(await this.translateCombined(chunk[0], sourceLang, targetLang));
        continue;
      }

      const sentinel = '\n<<<99182736>>>\n';
      const combined = chunk.join(sentinel);
      const translatedCombined = await this.translateCombined(combined, sourceLang, targetLang);
      const parts = translatedCombined.split(/\s*<{2,3}\s*99182736\s*>{2,3}\s*/);

      if (parts.length === chunk.length) {
        for (let j = 0; j < parts.length; j += 1) {
          results.push(parts[j].trim() || chunk[j]);
        }
      } else {
        // Graceful alignment fallback: translate items individually
        for (const item of chunk) {
          results.push(await this.translateCombined(item, sourceLang, targetLang));
        }
      }
    }

    return results;
  }
}

export function getActiveTranslationProvider(): TranslationProvider {
  if (overrideProviderForTests) {
    return overrideProviderForTests;
  }
  if (cachedAutoProvider) {
    return cachedAutoProvider;
  }

  if (env.DEEPL_API_KEY && env.DEEPL_API_KEY.trim().length > 0) {
    cachedAutoProvider = new DeepLProvider(env.DEEPL_API_KEY.trim(), env.DEEPL_API_URL);
  } else if (env.GOOGLE_TRANSLATE_API_KEY && env.GOOGLE_TRANSLATE_API_KEY.trim().length > 0) {
    cachedAutoProvider = new GoogleCloudTranslateProvider(env.GOOGLE_TRANSLATE_API_KEY.trim());
  } else if (env.LIBRETRANSLATE_URL && env.LIBRETRANSLATE_URL.trim().length > 0) {
    cachedAutoProvider = new LibreTranslateProvider(
      env.LIBRETRANSLATE_URL.trim(),
      env.LIBRETRANSLATE_API_KEY
    );
  } else {
    cachedAutoProvider = new GoogleFreeTranslateProvider();
  }

  return cachedAutoProvider;
}

export function isAutoTranslateEnabled(): boolean {
  if (overrideProviderForTests) return true;
  if (env.NODE_ENV === 'test') return false;
  if (env.AUTO_TRANSLATE_ENABLED.toLowerCase() === 'false') return false;

  // In production, disable fragile undocumented third-party scraping fallbacks
  // unless an official provider (DeepL / Google Cloud / LibreTranslate) is configured
  // or ALLOW_UNOFFICIAL_TRANSLATE_FALLBACK=true is explicitly opted into.
  const isProd = env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
  const hasOfficialProvider = Boolean(
    env.DEEPL_API_KEY?.trim() ||
      env.GOOGLE_TRANSLATE_API_KEY?.trim() ||
      env.LIBRETRANSLATE_URL?.trim()
  );
  if (isProd && !hasOfficialProvider && !env.ALLOW_UNOFFICIAL_TRANSLATE_FALLBACK_ENABLED) {
    return false;
  }

  return true;
}

export function setTranslationProviderForTesting(provider: TranslationProvider | null): void {
  overrideProviderForTests = provider;
  cachedAutoProvider = null;
  textTranslationCache.clear();
  inFlightRowTranslations.clear();
}

export function clearTranslationMemoryCache(): void {
  textTranslationCache.clear();
  inFlightRowTranslations.clear();
}

async function translateTextsWithStatus(
  texts: string[],
  sourceLang: string,
  targetLang: string
): Promise<{ values: string[]; failed: boolean }> {
  if (texts.length === 0) return { values: [], failed: false };
  const src = sourceLang.toLowerCase();
  const tgt = targetLang.toLowerCase();
  if (src === tgt) return { values: [...texts], failed: false };

  const output = new Array<string>(texts.length);
  const missingUnique: string[] = [];
  const missingIndexMap = new Map<string, number[]>();

  for (let i = 0; i < texts.length; i += 1) {
    const raw = texts[i];
    if (typeof raw !== 'string' || raw.trim().length === 0) {
      output[i] = raw ?? '';
      continue;
    }

    const cacheKey = getCacheKey(src, tgt, raw);
    const cached = textTranslationCache.get(cacheKey);
    if (cached !== undefined) {
      output[i] = cached;
      continue;
    }

    const indices = missingIndexMap.get(raw);
    if (indices) {
      indices.push(i);
    } else {
      missingIndexMap.set(raw, [i]);
      missingUnique.push(raw);
    }
  }

  if (missingUnique.length === 0) {
    return { values: output, failed: false };
  }

  const protectedItems = missingUnique.map((item) => protectTokens(item));
  const provider = getActiveTranslationProvider();

  try {
    const translatedMasked = await provider.translateBatch(
      protectedItems.map((p) => p.masked),
      src,
      tgt
    );

    if (translatedMasked.length !== missingUnique.length) {
      throw new Error(
        `Provider "${provider.name}" returned ${translatedMasked.length} items for ${missingUnique.length} inputs`
      );
    }

    for (let i = 0; i < missingUnique.length; i += 1) {
      const original = missingUnique[i];
      const restored = restoreTokens(translatedMasked[i] ?? original, protectedItems[i].tokens).trim();
      const finalVal = restored.length > 0 ? restored : original;
      setCacheEntry(getCacheKey(src, tgt, original), finalVal);

      for (const targetIdx of missingIndexMap.get(original) ?? []) {
        output[targetIdx] = finalVal;
      }
    }
    return { values: output, failed: false };
  } catch (err) {
    console.warn(
      JSON.stringify({
        event: 'i18n_translation_failed',
        provider: provider.name,
        sourceLang: src,
        targetLang: tgt,
        batchSize: missingUnique.length,
        error: err instanceof Error ? err.message : String(err),
      })
    );
    for (const original of missingUnique) {
      for (const targetIdx of missingIndexMap.get(original) ?? []) {
        output[targetIdx] = original;
      }
    }
    return { values: output, failed: true };
  }
}

/**
 * Translates an array of texts from `sourceLang` to `targetLang` with deduplication,
 * in-memory caching, token protection, and safe fallback on provider failure.
 */
export async function translateTexts(
  texts: string[],
  sourceLang: string,
  targetLang: string
): Promise<string[]> {
  const { values } = await translateTextsWithStatus(texts, sourceLang, targetLang);
  return values;
}

// ============================================================================
// Catalog Schema Extraction & Non-Destructive Merge
// ============================================================================
interface ExtractedField {
  key: string;
  kind: 'string' | 'string[]';
  sourceValue: string | string[];
}

function asNonEmptyString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asNonEmptyStringArray(val: unknown): string[] | null {
  if (!Array.isArray(val)) return null;
  const cleaned = val.map((item) => String(item ?? '').trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : null;
}

function pushStringField(fields: ExtractedField[], key: string, raw: unknown): void {
  const val = asNonEmptyString(raw);
  if (val) fields.push({ key, kind: 'string', sourceValue: val });
}

function pushArrayField(fields: ExtractedField[], key: string, raw: unknown): void {
  const val = asNonEmptyStringArray(raw);
  if (val) fields.push({ key, kind: 'string[]', sourceValue: val });
}

export function extractTranslatableFields(
  table: TranslatableTable,
  record: Record<string, unknown>
): ExtractedField[] {
  const fields: ExtractedField[] = [];

  switch (table) {
    case 'destinations': {
      pushStringField(fields, 'name', record.name);
      pushStringField(fields, 'tagline', record.tagline);
      pushStringField(fields, 'shortDescription', record.short_description ?? record.shortDescription);
      pushStringField(fields, 'description', record.description);
      pushStringField(fields, 'category', record.category);
      pushStringField(fields, 'bestTimeToVisit', record.best_time_to_visit ?? record.bestTimeToVisit);
      pushArrayField(fields, 'highlights', record.highlights);

      const practical = (record.practical_info ?? record.practicalInfo) as
        | Record<string, unknown>
        | undefined;
      if (practical && typeof practical === 'object') {
        pushStringField(fields, 'bestSeason', practical.bestSeason);
        pushStringField(fields, 'climate', practical.climate);
        pushStringField(fields, 'airport', practical.airport);
        pushStringField(fields, 'recommendedStay', practical.recommendedStay);
        pushArrayField(fields, 'localTips', practical.localTips);
      }
      break;
    }

    case 'tours': {
      pushStringField(fields, 'title', record.title);
      pushStringField(fields, 'subheadline', record.subheadline);
      pushStringField(fields, 'overview', record.overview);
      pushStringField(fields, 'description', record.description);
      pushStringField(fields, 'category', record.category);
      pushStringField(fields, 'city', record.city);
      pushStringField(fields, 'duration', record.duration);
      pushStringField(fields, 'badge', record.badge);
      pushStringField(fields, 'inquiryInfo', record.inquiry_info ?? record.inquiryInfo);
      pushArrayField(fields, 'highlights', record.highlights);
      pushArrayField(fields, 'included', record.included);
      pushArrayField(fields, 'excluded', record.excluded);

      if (Array.isArray(record.itinerary) && record.itinerary.length > 0) {
        const steps = record.itinerary as Array<Record<string, unknown>>;
        const titles = steps.map((s) => String(s?.title ?? '').trim());
        const descs = steps.map((s) => String(s?.desc ?? '').trim());
        if (titles.some(Boolean)) {
          fields.push({ key: 'itineraryTitles', kind: 'string[]', sourceValue: titles });
        }
        if (descs.some(Boolean)) {
          fields.push({ key: 'itineraryDescs', kind: 'string[]', sourceValue: descs });
        }
      }
      break;
    }

    case 'packages': {
      pushStringField(fields, 'title', record.title);
      pushStringField(fields, 'overview', record.overview);
      pushStringField(fields, 'description', record.description);
      pushStringField(fields, 'category', record.category);
      pushStringField(fields, 'duration', record.duration);
      pushStringField(fields, 'route', record.route);
      pushStringField(fields, 'hotels', record.hotels);
      pushStringField(fields, 'accommodation', record.accommodation);
      pushStringField(fields, 'badge', record.badge);
      pushArrayField(fields, 'highlights', record.highlights);
      pushArrayField(fields, 'inclusions', record.inclusions);
      pushArrayField(fields, 'exclusions', record.exclusions);
      break;
    }

    case 'package_itinerary_days': {
      pushStringField(fields, 'title', record.title);
      pushStringField(fields, 'desc', record.description ?? record.desc);
      pushStringField(fields, 'meals', record.meals);
      pushStringField(fields, 'accommodation', record.accommodation);
      break;
    }

    case 'cruises': {
      pushStringField(fields, 'title', record.title);
      pushStringField(fields, 'profileTitle', record.profile_title ?? record.profileTitle);
      pushStringField(fields, 'cruiseType', record.cruise_type ?? record.cruiseType);
      pushStringField(fields, 'vesselType', record.vessel_type ?? record.vesselType);
      pushStringField(fields, 'route', record.route);
      pushStringField(fields, 'capacity', record.capacity);
      pushStringField(fields, 'duration', record.duration);
      pushStringField(fields, 'badge', record.badge);
      pushStringField(fields, 'lead', record.lead);
      pushStringField(fields, 'description', record.description);
      pushStringField(fields, 'cabins', record.cabins);
      pushArrayField(fields, 'highlights', record.highlights);
      pushArrayField(fields, 'amenities', record.amenities);

      const shipInfo = (record.ship_info ?? record.shipInfo) as Record<string, unknown> | undefined;
      if (shipInfo && typeof shipInfo === 'object') {
        pushStringField(fields, 'shipDining', shipInfo.dining);
        pushStringField(fields, 'shipCrewRatio', shipInfo.crewRatio);
      }

      if (Array.isArray(record.itinerary) && record.itinerary.length > 0) {
        const steps = record.itinerary as Array<Record<string, unknown>>;
        const ports = steps.map((s) => String(s?.port ?? '').trim());
        const activities = steps.map((s) => String(s?.activity ?? '').trim());
        const descs = steps.map((s) => String(s?.desc ?? '').trim());
        if (ports.some(Boolean)) {
          fields.push({ key: 'itineraryPorts', kind: 'string[]', sourceValue: ports });
        }
        if (activities.some(Boolean)) {
          fields.push({ key: 'itineraryActivities', kind: 'string[]', sourceValue: activities });
        }
        if (descs.some(Boolean)) {
          fields.push({ key: 'itineraryDescs', kind: 'string[]', sourceValue: descs });
        }
      }
      break;
    }

    case 'experiences': {
      pushStringField(fields, 'title', record.title);
      pushStringField(fields, 'location', record.location);
      pushStringField(fields, 'category', record.category);
      pushStringField(fields, 'duration', record.duration);
      pushStringField(fields, 'badge', record.badge);
      pushStringField(fields, 'description', record.description);
      pushStringField(fields, 'inquiryCta', record.inquiry_cta ?? record.inquiryCta);
      pushArrayField(fields, 'highlights', record.highlights);

      const practical = (record.practical_info ?? record.practicalInfo) as
        | Record<string, unknown>
        | undefined;
      if (practical && typeof practical === 'object') {
        pushStringField(fields, 'timing', practical.timing);
        pushStringField(fields, 'dressCode', practical.dressCode);
        pushStringField(fields, 'physicalLevel', practical.physicalLevel);
        pushArrayField(fields, 'practicalIncluded', practical.included);
      }
      break;
    }

    case 'special_offers': {
      pushStringField(fields, 'title', record.title);
      pushStringField(fields, 'discount', record.discount_label ?? record.discount);
      pushStringField(fields, 'description', record.description);
      pushStringField(fields, 'validity', record.validity_label ?? record.validity);
      pushStringField(fields, 'category', record.category);
      pushStringField(fields, 'badge', record.badge);
      break;
    }

    case 'journal_articles': {
      pushStringField(fields, 'title', record.title);
      pushStringField(fields, 'excerpt', record.excerpt);
      pushStringField(fields, 'category', record.category);
      pushStringField(fields, 'readTime', record.read_time ?? record.readTime);
      pushStringField(fields, 'authorRole', record.author_role ?? record.authorRole);
      pushArrayField(fields, 'content', record.content);
      pushArrayField(fields, 'tags', record.tags);
      break;
    }
  }

  return fields;
}

function hasExistingFieldTranslation(
  langEntry: Record<string, unknown> | undefined,
  field: ExtractedField
): boolean {
  if (!langEntry) return false;
  let existing = langEntry[field.key];
  // Backwards compatibility: existing Arabic package_itinerary_days used `description` instead of `desc`
  if (existing === undefined && field.key === 'desc') {
    existing = langEntry.description;
  }

  if (field.kind === 'string') {
    return typeof existing === 'string' && existing.trim().length > 0;
  }

  return (
    Array.isArray(existing) &&
    existing.length > 0 &&
    existing.some((item) => String(item ?? '').trim().length > 0)
  );
}

export function getMissingTranslatableFields(
  table: TranslatableTable,
  record: Record<string, unknown>,
  targetLang: SupportedLanguage
): ExtractedField[] {
  if (targetLang === DEFAULT_LANGUAGE) return [];
  const allFields = extractTranslatableFields(table, record);
  const translations = (record.translations ?? {}) as TranslationsMap;
  const langEntry = translations[targetLang];
  return allFields.filter((field) => !hasExistingFieldTranslation(langEntry, field));
}

function cloneTranslationsMap(translations?: TranslationsMap | null): TranslationsMap {
  const result: TranslationsMap = {};
  if (!translations || typeof translations !== 'object') return result;
  for (const [lang, fields] of Object.entries(translations)) {
    if (fields && typeof fields === 'object') {
      result[lang] = { ...fields };
    }
  }
  return result;
}

/**
 * Translates all missing translatable fields on a catalog record for the specified target languages,
 * strictly deep-merging into `translations` JSONB without overwriting existing manual translations.
 */
export async function translateCatalogRecord(
  table: TranslatableTable,
  record: Record<string, unknown>,
  targetLanguages: readonly SupportedLanguage[] = TARGET_LANGUAGES
): Promise<{ translations: TranslationsMap; changed: boolean; translatedLanguages: SupportedLanguage[] }> {
  const merged = cloneTranslationsMap(record.translations as TranslationsMap | undefined);
  let changed = false;
  const translatedLanguages: SupportedLanguage[] = [];

  const validLangs = targetLanguages.filter(
    (lang): lang is Exclude<SupportedLanguage, 'en'> =>
      lang !== DEFAULT_LANGUAGE && isSupportedLanguage(lang)
  );

  const langConcurrency = 3;
  for (let i = 0; i < validLangs.length; i += langConcurrency) {
    const langSlice = validLangs.slice(i, i + langConcurrency);
    await Promise.all(
      langSlice.map(async (lang) => {
        const missingFields = getMissingTranslatableFields(
          table,
          { ...record, translations: merged },
          lang
        );

        if (missingFields.length === 0) return;

        // Flatten all missing string values into a single batch for maximum efficiency
        const flatInputs: string[] = [];
        const fieldSpans: Array<{ field: ExtractedField; start: number; length: number }> = [];

        for (const field of missingFields) {
          const start = flatInputs.length;
          if (field.kind === 'string') {
            flatInputs.push(field.sourceValue as string);
            fieldSpans.push({ field, start, length: 1 });
          } else {
            const arr = field.sourceValue as string[];
            flatInputs.push(...arr);
            fieldSpans.push({ field, start, length: arr.length });
          }
        }

        const { values: translatedFlat, failed } = await translateTextsWithStatus(
          flatInputs,
          DEFAULT_LANGUAGE,
          lang
        );

        // Never persist untranslated English fallbacks into translations[lang] when provider failed
        if (failed) {
          return;
        }

        const nextLangObj: Record<string, unknown> = { ...(merged[lang] ?? {}) };
        let langChanged = false;

        for (const span of fieldSpans) {
          if (span.field.kind === 'string') {
            const val = (translatedFlat[span.start] ?? '').trim();
            if (val) {
              nextLangObj[span.field.key] = val;
              langChanged = true;
            }
          } else {
            const vals = translatedFlat
              .slice(span.start, span.start + span.length)
              .map((v) => v.trim());
            if (vals.some(Boolean)) {
              nextLangObj[span.field.key] = vals;
              langChanged = true;
            }
          }
        }

        if (langChanged) {
          merged[lang] = nextLangObj;
          changed = true;
          translatedLanguages.push(lang);
        }
      })
    );
  }

  return { translations: merged, changed, translatedLanguages };
}

async function persistTranslationsToDb(
  table: TranslatableTable,
  rowId: string,
  newTranslations: TranslationsMap
): Promise<TranslationsMap> {
  const supabase = getSupabaseClient();

  // Re-read current translations right before writing to guarantee zero data loss on concurrent edits
  const { data: currentRow, error: readErr } = await supabase
    .from(table)
    .select('translations')
    .eq('id', rowId)
    .maybeSingle();

  if (readErr) {
    throw new Error(`Failed reading current translations for ${table}/${rowId}: ${readErr.message}`);
  }

  const dbTranslations = cloneTranslationsMap(
    (currentRow as { translations?: TranslationsMap | null } | null)?.translations
  );

  // Deep-merge: existing DB keys take precedence so manual admin edits are never clobbered
  for (const [lang, fields] of Object.entries(newTranslations)) {
    if (!fields || typeof fields !== 'object') continue;
    const existingLang = { ...(dbTranslations[lang] ?? {}) };
    for (const [key, val] of Object.entries(fields)) {
      const hasExisting =
        (typeof existingLang[key] === 'string' && String(existingLang[key]).trim().length > 0) ||
        (Array.isArray(existingLang[key]) && (existingLang[key] as unknown[]).length > 0);
      if (!hasExisting) {
        existingLang[key] = val;
      }
    }
    dbTranslations[lang] = existingLang;
  }

  const { error: updateErr } = await supabase
    .from(table)
    .update({ translations: dbTranslations })
    .eq('id', rowId);

  if (updateErr) {
    throw new Error(`Failed updating translations for ${table}/${rowId}: ${updateErr.message}`);
  }

  return dbTranslations;
}

/**
 * Ensures a single row has complete translations for `targetLanguages`,
 * deduplicating concurrent requests via an in-flight lock map and persisting back to Supabase.
 */
export async function ensureRowTranslated(
  table: TranslatableTable,
  record: Record<string, unknown>,
  targetLanguages: readonly SupportedLanguage[],
  options?: { persist?: boolean; invalidateCache?: boolean }
): Promise<TranslationsMap> {
  const rowId = typeof record.id === 'string' ? record.id : '';
  const validTargets = targetLanguages.filter(
    (l): l is Exclude<SupportedLanguage, 'en'> => l !== DEFAULT_LANGUAGE && isSupportedLanguage(l)
  );

  const currentMap = cloneTranslationsMap(record.translations as TranslationsMap | undefined);
  if (validTargets.length === 0 || !isAutoTranslateEnabled()) {
    return currentMap;
  }

  const needsWork = validTargets.some(
    (lang) => getMissingTranslatableFields(table, record, lang).length > 0
  );
  if (!needsWork) {
    return currentMap;
  }

  const lockKey = rowId ? `${table}:${rowId}:${validTargets.join(',')}` : '';
  if (lockKey) {
    const existingFlight = inFlightRowTranslations.get(lockKey);
    if (existingFlight) {
      return existingFlight;
    }
  }

  const task = (async (): Promise<TranslationsMap> => {
    try {
      const { translations, changed } = await translateCatalogRecord(table, record, validTargets);
      if (!changed) return translations;

      if (options?.persist !== false && rowId) {
        const persisted = await persistTranslationsToDb(table, rowId, translations);
        if (options?.invalidateCache !== false) {
          invalidateCatalogCacheByPrefix(...TABLE_CACHE_PREFIXES[table]);
        }
        return persisted;
      }

      return translations;
    } catch (err) {
      console.warn(
        JSON.stringify({
          event: 'i18n_row_translation_error',
          table,
          rowId,
          targetLanguages: validTargets,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return currentMap;
    }
  })();

  if (lockKey) {
    inFlightRowTranslations.set(lockKey, task);
    try {
      return await task;
    } finally {
      inFlightRowTranslations.delete(lockKey);
    }
  }

  return task;
}

/**
 * Read-time on-demand translation helper for public catalog endpoints.
 * Translates any rows missing `translations[lang]` with bounded concurrency,
 * persists back to Supabase, and updates only the requested `translations[lang]`
 * entry on the returned row objects in place (preserving slim single-language payloads).
 *
 * When `options.nonBlocking` is true, translation runs in the background so public
 * HTTP requests never stall waiting on external translation providers.
 * Never throws — degrades gracefully on any error.
 */
export async function ensureRowsTranslatedForLang<
  T extends { id: string; translations?: TranslationsMap | null }
>(
  table: TranslatableTable,
  rows: T[],
  lang: SupportedLanguage,
  options?: { nonBlocking?: boolean }
): Promise<T[]> {
  if (!lang || lang === DEFAULT_LANGUAGE || !isSupportedLanguage(lang) || rows.length === 0) {
    return rows;
  }
  if (!isAutoTranslateEnabled()) {
    return rows;
  }

  const missingRows = rows.filter(
    (row) => getMissingTranslatableFields(table, row as unknown as Record<string, unknown>, lang).length > 0
  );

  if (missingRows.length === 0) {
    return rows;
  }

  const runTranslation = async (): Promise<void> => {
    try {
      const concurrency = 3;
      let anyUpdated = false;

      for (let i = 0; i < missingRows.length; i += concurrency) {
        const slice = missingRows.slice(i, i + concurrency);
        await Promise.all(
          slice.map(async (row) => {
            const updatedMap = await ensureRowTranslated(
              table,
              row as unknown as Record<string, unknown>,
              [lang],
              { persist: true, invalidateCache: false }
            );
            if (updatedMap[lang] && Object.keys(updatedMap[lang]).length > 0) {
              // Preserve slim single-language rows instead of attaching all 7 languages in memory
              row.translations = {
                ...(row.translations ?? {}),
                [lang]: updatedMap[lang],
              };
              anyUpdated = true;
            }
          })
        );
      }

      // In background non-blocking mode, invalidate aggregated caches once persisted
      // so subsequent home/search calls pick up the fresh translations cleanly.
      if (anyUpdated && options?.nonBlocking) {
        invalidateCatalogCacheByPrefix('home:', 'search:');
      }
    } catch (err) {
      console.warn(
        JSON.stringify({
          event: 'i18n_read_time_translation_failed',
          table,
          lang,
          rowCount: missingRows.length,
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  };

  if (options?.nonBlocking) {
    trackBackgroundTask(`i18n:read:${table}:${lang}`, runTranslation());
    return rows;
  }

  await runTranslation();
  return rows;
}

/**
 * Write-time non-blocking translation trigger for Admin create/update endpoints.
 * Translates all missing target languages in the background, persists to Supabase,
 * and invalidates `catalogCache`. Tracked via `trackBackgroundTask` so Vercel
 * `waitUntil()` and graceful Node shutdown wait for writes to complete.
 */
export function scheduleRecordTranslation(
  table: TranslatableTable,
  record: Record<string, unknown>,
  targetLanguages: readonly SupportedLanguage[] = TARGET_LANGUAGES
): void {
  if (!isAutoTranslateEnabled()) return;

  const task = (async () => {
    try {
      await ensureRowTranslated(table, record, targetLanguages, {
        persist: true,
        invalidateCache: true,
      });

      // If this is a package with nested itinerary days, also translate its itinerary days
      if (table === 'packages' && typeof record.id === 'string') {
        const supabase = getSupabaseClient();
        const { data: days } = await supabase
          .from('package_itinerary_days')
          .select('*')
          .eq('package_id', record.id);

        if (Array.isArray(days) && days.length > 0) {
          for (const day of days) {
            await ensureRowTranslated(
              'package_itinerary_days',
              day as Record<string, unknown>,
              targetLanguages,
              { persist: true, invalidateCache: false }
            );
          }
          invalidateCatalogCacheByPrefix(...TABLE_CACHE_PREFIXES.packages);
        }
      }
    } catch (err) {
      logger.warn('i18n_write_time_translation_failed', {
        table,
        rowId: typeof record.id === 'string' ? record.id : undefined,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  })();

  trackBackgroundTask(`i18n:write:${table}`, task);
}
