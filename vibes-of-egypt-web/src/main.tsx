import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { isSupportedLanguage } from '@/config/languages';
import { preloadLocale } from '@/context/LanguageContext';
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

let initialNonEnLang: Exclude<Parameters<typeof preloadLocale>[0], 'en'> | null = null;
if (typeof window !== 'undefined') {
  try {
    const saved = window.localStorage.getItem('voe_language');
    if (isSupportedLanguage(saved) && saved !== 'en') {
      initialNonEnLang = saved;
    }
  } catch {
    // Ignore storage errors
  }
}

if (initialNonEnLang) {
  preloadLocale(initialNonEnLang).catch(() => {}).finally(renderApp);
} else {
  renderApp();
}
