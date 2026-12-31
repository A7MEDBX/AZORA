import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { DEFAULT_LANGUAGE, type SupportedLanguage } from '@/config/languages';
import { extractLocaleFromPathname } from '@/config/seo';
import { preloadLocale } from '@/context/LanguageContext';
import { prefetchCurrentRoute } from '@/services/prefetchRoute';
import '@/styles/globals.css';

function renderApp() {
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  );
}

let initialLang: SupportedLanguage = DEFAULT_LANGUAGE;
if (typeof window !== 'undefined') {
  // Activate preloaded non-blocking Google Fonts stylesheet (CSP-safe, zero inline handlers)
  const fontLink = document.getElementById('voe-google-fonts') as HTMLLinkElement | null;
  if (fontLink && fontLink.media !== 'all') {
    fontLink.media = 'all';
  }

  // URL prefix is the canonical language source of truth (never IP/header auto-redirects)
  const parsedLocale = extractLocaleFromPathname(window.location.pathname);
  initialLang = parsedLocale.lang ?? DEFAULT_LANGUAGE;
  document.documentElement.lang = initialLang;
  document.documentElement.dir = initialLang === 'ar' ? 'rtl' : 'ltr';

  // Start the active route's LCP hero image preload & API fetch immediately in parallel with chunk loading
  prefetchCurrentRoute(window.location.pathname, initialLang);
}

if (initialLang !== 'en') {
  preloadLocale(initialLang).catch(() => {}).finally(renderApp);
} else {
  renderApp();
}
