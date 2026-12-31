import { useEffect } from 'react';
import type { JsonLdObject } from '@/utils/structuredData';

/**
 * Safely manages a <script type="application/ld+json"> tag in document.head.
 * Non-executable application/ld+json blocks are CSP-safe under script-src 'self'.
 * Automatically cleans up on unmount so stale route schemas never persist across SPA navigation.
 */
export function useJsonLd(id: string, schema: JsonLdObject | null | undefined): void {
  const serialized = schema ? JSON.stringify(schema) : null;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const selector = `script[type="application/ld+json"][data-voe-jsonld="${id}"]`;
    let script = document.head.querySelector(selector) as HTMLScriptElement | null;

    if (!serialized) {
      if (script) script.remove();
      return;
    }

    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-voe-jsonld', id);
      document.head.appendChild(script);
    }

    script.textContent = serialized;

    return () => {
      const existing = document.head.querySelector(selector);
      if (existing) existing.remove();
    };
  }, [id, serialized]);
}
