import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import translationsData from '@/data/translations.json';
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

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = getLanguageDir(language);
    }
  }, [language]);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    if (!isSupportedLanguage(lang)) return;
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('voe_language', lang);
      } catch {
        // Ignore storage errors
      }
      document.documentElement.lang = lang;
      document.documentElement.dir = getLanguageDir(lang);
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const dicts = translationsData as Record<string, Record<string, string>>;
      const dict = dicts[language];
      if (dict && typeof dict[key] === 'string' && dict[key].trim().length > 0) {
        return dict[key];
      }
      const enDict = dicts[DEFAULT_LANGUAGE];
      if (enDict && typeof enDict[key] === 'string' && enDict[key].trim().length > 0) {
        return enDict[key];
      }
      return fallback || key;
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, dir: getLanguageDir(language), setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
