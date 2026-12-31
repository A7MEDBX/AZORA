import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css';

// Activate preloaded non-blocking Google Fonts stylesheet (CSP-safe, zero inline handlers)
if (typeof document !== 'undefined') {
  const fontLink = document.getElementById('voe-admin-fonts') as HTMLLinkElement | null;
  if (fontLink && fontLink.media !== 'all') {
    fontLink.media = 'all';
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
