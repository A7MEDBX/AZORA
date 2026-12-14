import React from 'react';
import { Globe } from 'lucide-react';
import type { TranslationsMap } from '@/types/admin';

export type AdminLanguageCode = 'en' | 'ar' | 'fr' | 'de' | 'es' | 'ja' | 'ru';

export interface AdminLanguageOption {
  code: AdminLanguageCode;
  label: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
}

export const ADMIN_LANGUAGES: AdminLanguageOption[] = [
  { code: 'en', label: 'EN', nativeLabel: 'Default', dir: 'ltr' },
  { code: 'ar', label: 'AR', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'FR', nativeLabel: 'Français', dir: 'ltr' },
  { code: 'de', label: 'DE', nativeLabel: 'Deutsch', dir: 'ltr' },
  { code: 'es', label: 'ES', nativeLabel: 'Español', dir: 'ltr' },
  { code: 'ja', label: 'JA', nativeLabel: '日本語', dir: 'ltr' },
  { code: 'ru', label: 'RU', nativeLabel: 'Русский', dir: 'ltr' },
];

export function hasLanguageContent(translations: TranslationsMap | undefined, lang: AdminLanguageCode): boolean {
  if (lang === 'en' || !translations) return false;
  const entry = translations[lang];
  if (!entry || typeof entry !== 'object') return false;
  return Object.values(entry).some((val) => {
    if (typeof val === 'string') return val.trim().length > 0;
    if (Array.isArray(val)) return val.some((v) => String(v ?? '').trim().length > 0);
    return false;
  });
}

export function getTransText(translations: TranslationsMap, lang: AdminLanguageCode, field: string): string {
  const val = translations?.[lang]?.[field];
  return typeof val === 'string' ? val : '';
}

export function setTransText(
  translations: TranslationsMap,
  lang: AdminLanguageCode,
  field: string,
  value: string
): TranslationsMap {
  const nextLang = { ...(translations[lang] ?? {}), [field]: value };
  return { ...translations, [lang]: nextLang };
}

export function getTransList(translations: TranslationsMap, lang: AdminLanguageCode, field: string): string[] {
  const val = translations?.[lang]?.[field];
  return Array.isArray(val) ? val.map((v) => String(v)) : [];
}

export function setTransList(
  translations: TranslationsMap,
  lang: AdminLanguageCode,
  field: string,
  value: string[]
): TranslationsMap {
  const nextLang = { ...(translations[lang] ?? {}), [field]: value };
  return { ...translations, [lang]: nextLang };
}

/** Strips empty strings / empty arrays so only meaningful translations are persisted to JSONB. */
export function cleanTranslations(translations: TranslationsMap): TranslationsMap {
  const cleaned: TranslationsMap = {};
  for (const [lang, fields] of Object.entries(translations ?? {})) {
    if (lang === 'en' || !fields || typeof fields !== 'object') continue;
    const cleanFields: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(fields)) {
      if (typeof val === 'string') {
        const trimmed = val.trim();
        if (trimmed) cleanFields[key] = trimmed;
      } else if (Array.isArray(val)) {
        const items = val.map((v) => String(v).trim()).filter(Boolean);
        if (items.length > 0) cleanFields[key] = items;
      }
    }
    if (Object.keys(cleanFields).length > 0) {
      cleaned[lang] = cleanFields;
    }
  }
  return cleaned;
}

/**
 * Resolves a required primary text field on submit:
 * uses the English value if filled, otherwise falls back to the active language
 * or the first non-empty translation so creating directly in AR/FR/DE/ES/JA/RU works cleanly.
 */
export function resolvePrimaryText(
  primaryValue: string,
  translations: TranslationsMap,
  field: string,
  activeLang: AdminLanguageCode
): string {
  const trimmed = primaryValue.trim();
  if (trimmed) return trimmed;

  if (activeLang !== 'en') {
    const activeVal = getTransText(translations, activeLang, field).trim();
    if (activeVal) return activeVal;
  }

  for (const lang of ADMIN_LANGUAGES) {
    if (lang.code === 'en') continue;
    const val = getTransText(translations, lang.code, field).trim();
    if (val) return val;
  }

  return '';
}

/**
 * Resolves a required primary string[] field (e.g. Journal content paragraphs) on submit.
 */
export function resolvePrimaryList(
  primaryValues: string[],
  translations: TranslationsMap,
  field: string,
  activeLang: AdminLanguageCode
): string[] {
  const cleanedPrimary = primaryValues.map((v) => v.trim()).filter(Boolean);
  if (cleanedPrimary.length > 0) return cleanedPrimary;

  if (activeLang !== 'en') {
    const activeList = getTransList(translations, activeLang, field)
      .map((v) => v.trim())
      .filter(Boolean);
    if (activeList.length > 0) return activeList;
  }

  for (const lang of ADMIN_LANGUAGES) {
    if (lang.code === 'en') continue;
    const list = getTransList(translations, lang.code, field)
      .map((v) => v.trim())
      .filter(Boolean);
    if (list.length > 0) return list;
  }

  return [];
}

/**
 * Ensures a valid kebab-case slug even when creating exclusively in non-Latin scripts (AR/JA/RU).
 */
export function resolveSafeSlug(
  slugValue: string,
  fallbackPrefix: string,
  fallbackSource: string
): string {
  const trimmed = slugValue.trim();
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmed) && trimmed.length >= 2) {
    return trimmed;
  }
  const derived = fallbackSource
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  if (derived.length >= 2) {
    return derived;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

interface LanguageTabsProps {
  activeLang: AdminLanguageCode;
  onChange: (lang: AdminLanguageCode) => void;
  translations?: TranslationsMap;
  compact?: boolean;
}

export const LanguageTabs: React.FC<LanguageTabsProps> = ({
  activeLang,
  onChange,
  translations,
  compact = false,
}) => {
  return (
    <div className={`lang-tabs-bar ${compact ? 'lang-tabs-compact' : ''}`}>
      <div className="lang-tabs-header">
        <span className="lang-tabs-title">
          <Globe size={14} />
          Content Language
        </span>
        <span className="lang-tabs-hint">
          {activeLang === 'en'
            ? 'Editing primary English fields (default fallback)'
            : `Editing ${activeLang.toUpperCase()} translation — blank fields fall back to English`}
        </span>
      </div>
      <div className="lang-tabs-list" role="tablist" aria-label="Content language">
        {ADMIN_LANGUAGES.map((lang) => {
          const isActive = activeLang === lang.code;
          const filled = hasLanguageContent(translations, lang.code);
          return (
            <button
              key={lang.code}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`lang-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => onChange(lang.code)}
            >
              <span className="lang-tab-code">{lang.label}</span>
              {!compact && <span className="lang-tab-native">{lang.nativeLabel}</span>}
              {filled && <span className="lang-tab-dot" title="Has saved translation" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
