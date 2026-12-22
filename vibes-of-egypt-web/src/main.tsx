import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { DEFAULT_LANGUAGE, isSupportedLanguage, type SupportedLanguage } from '@/config/languages';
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
  try {
    const saved = window.localStorage.getItem('voe_language');
    if (isSupportedLanguage(saved)) {
      initialLang = saved;
    }
  } catch {
    // Ignore storage errors
  }

  // Start the active route's API fetch immediately in parallel with chunk & locale loading
  prefetchCurrentRoute(window.location.pathname, initialLang);
}

if (initialLang !== 'en') {
  preloadLocale(initialLang).catch(() => {}).finally(renderApp);
} else {
  renderApp();
}
