import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useInRouterContext, useLocation, useNavigate } from 'react-router-dom';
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
import { extractLocaleFromPathname, localizePath as buildLocalizedPath } from '@/config/seo';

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
  localizePath: (path: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  language: DEFAULT_LANGUAGE,
  dir: 'ltr',
  setLanguage: () => {},
  t: (key: string, fallback?: string) => fallback || key,
  localizePath: (path: string) => path,
});

function readSavedLanguage(): SupportedLanguage {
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

function persistLanguage(lang: SupportedLanguage): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('voe_language', lang);
  } catch {
    // Ignore storage errors
  }
  document.documentElement.lang = lang;
  document.documentElement.dir = getLanguageDir(lang);
}

/**
 * Router-aware provider: URL prefix (/:lang/...) is the single source of truth for SEO
 * consistency between URL, HTML lang/dir, canonical, and hreflang. Never IP-redirects.
 */
const RouterSyncedLanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [localeVersion, setLocaleVersion] = useState(0);

  const parsed = useMemo(
    () => extractLocaleFromPathname(location.pathname),
    [location.pathname]
  );
  const language: SupportedLanguage = parsed.lang ?? DEFAULT_LANGUAGE;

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

  const setLanguage = useCallback(
    (nextLang: SupportedLanguage) => {
      if (!isSupportedLanguage(nextLang)) return;
      persistLanguage(nextLang);
      if (!loadedLocales[nextLang]) {
        void preloadLocale(nextLang)
          .then(() => setLocaleVersion((v) => v + 1))
          .catch(() => {});
      }
      const nextUrl = buildLocalizedPath(
        `${location.pathname}${location.search}${location.hash}`,
        nextLang
      );
      if (nextUrl !== `${location.pathname}${location.search}${location.hash}`) {
        navigate(nextUrl);
      }
    },
    [location.pathname, location.search, location.hash, navigate]
  );

  const t = useCallback(
    (key: string, fallback?: string): string => {
      void localeVersion;
      return translateStatic(language, key, fallback);
    },
    [language, localeVersion]
  );

  const localizePath = useCallback(
    (path: string): string => buildLocalizedPath(path, language),
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{ language, dir: getLanguageDir(language), setLanguage, t, localizePath }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

/**
 * Standalone provider fallback when rendered outside a React Router (e.g. isolated unit tests).
 */
const StandaloneLanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(readSavedLanguage);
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
        .catch(() => {});
      return () => {
        active = false;
      };
    }
  }, [language]);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    if (!isSupportedLanguage(lang)) return;
    persistLanguage(lang);
    setLanguageState(lang);
    if (!loadedLocales[lang]) {
      void preloadLocale(lang)
        .then(() => {
          setLocaleVersion((v) => v + 1);
        })
        .catch(() => {});
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      void localeVersion;
      return translateStatic(language, key, fallback);
    },
    [language, localeVersion]
  );

  const localizePath = useCallback(
    (path: string): string => buildLocalizedPath(path, language),
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{ language, dir: getLanguageDir(language), setLanguage, t, localizePath }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <RouterSyncedLanguageProvider>{children}</RouterSyncedLanguageProvider>;
  }
  return <StandaloneLanguageProvider>{children}</StandaloneLanguageProvider>;
};

export const useLanguage = () => useContext(LanguageContext);
