import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import enDict from '@/data/locales/en.json';
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  SUPPORTED_LANGUAGES,
  getLanguageDir,
  isSupportedLanguage,
  type LanguageOption,
  type SupportedLanguage,
} from '@/config/languages';

export { LANGUAGES, SUPPORTED_LANGUAGES, type LanguageOption };

type TranslationDict = Record<string, string>;

const loadedLocales: Partial<Record<SupportedLanguage, TranslationDict>> = {
  en: enDict as TranslationDict,
};

const inFlightLocaleLoads = new Map<SupportedLanguage, Promise<TranslationDict>>();

const LOCALE_LOADERS: Record<
  Exclude<SupportedLanguage, 'en'>,
  () => Promise<{ default: TranslationDict }>
> = {
  ar: () => import('@/data/locales/ar.json'),
  de: () => import('@/data/locales/de.json'),
  fr: () => import('@/data/locales/fr.json'),
  es: () => import('@/data/locales/es.json'),
  ja: () => import('@/data/locales/ja.json'),
  ru: () => import('@/data/locales/ru.json'),
};

export async function preloadLocale(lang: SupportedLanguage): Promise<TranslationDict> {
  const existing = loadedLocales[lang];
  if (existing) return existing;

  const pending = inFlightLocaleLoads.get(lang);
  if (pending) return pending;

  if (lang === 'en') {
    return loadedLocales.en as TranslationDict;
  }

  const loader = LOCALE_LOADERS[lang];
  const promise = loader()
    .then((mod) => {
      const dict = (mod.default ?? {}) as TranslationDict;
      loadedLocales[lang] = dict;
      return dict;
    })
    .finally(() => {
      inFlightLocaleLoads.delete(lang);
    });

  inFlightLocaleLoads.set(lang, promise);
  return promise;
}

export function translateStatic(lang: SupportedLanguage, key: string, fallback?: string): string {
  const dict = loadedLocales[lang];
  if (dict && typeof dict[key] === 'string' && dict[key].trim().length > 0) {
    return dict[key];
  }
  const defaultDict = loadedLocales[DEFAULT_LANGUAGE];
  if (defaultDict && typeof defaultDict[key] === 'string' && defaultDict[key].trim().length > 0) {
    return defaultDict[key];
  }
  return fallback || key;
}

interface LanguageContextType {
  language: SupportedLanguage;
  dir: 'ltr' | 'rtl';
  setLanguage: (lang: SupportedLanguage) => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  language: DEFAULT_LANGUAGE,
  dir: 'ltr',
  setLanguage: () => {},
  t: (key: string, fallback?: string) => fallback || key,
});

function readInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    const saved = window.localStorage.getItem('voe_language');
    if (isSupportedLanguage(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return DEFAULT_LANGUAGE;
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(readInitialLanguage);
  const [localeVersion, setLocaleVersion] = useState(0);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = getLanguageDir(language);
    }

    if (!loadedLocales[language]) {
      let active = true;
      void preloadLocale(language)
        .then(() => {
          if (active) {
            setLocaleVersion((v) => v + 1);
          }
        })
        .catch(() => {
          // Safely keep English fallback if dynamic chunk fails to load
        });
      return () => {
        active = false;
      };
    }
  }, [language]);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    if (!isSupportedLanguage(lang)) return;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('voe_language', lang);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang = lang;
      document.documentElement.dir = getLanguageDir(lang);
    }
    setLanguageState(lang);
    if (!loadedLocales[lang]) {
      void preloadLocale(lang)
        .then(() => {
          setLocaleVersion((v) => v + 1);
        })
        .catch(() => {
          // Safely keep English fallback if dynamic chunk fails to load
        });
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      void localeVersion;
      return translateStatic(language, key, fallback);
    },
    [language, localeVersion]
  );

  return (
    <LanguageContext.Provider value={{ language, dir: getLanguageDir(language), setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
