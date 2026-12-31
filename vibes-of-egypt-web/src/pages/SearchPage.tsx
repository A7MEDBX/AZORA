import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { SearchFeature } from '@/features/search';
import { usePageMeta } from '@/hooks/usePageMeta';

export default function SearchPage() {
  const { t } = useLanguage();

  usePageMeta({
    title: t('search_page_title', 'Discover Egypt'),
    description: t(
      'search_page_subtitle',
      'Search across all destinations, private tours, luxury Nile cruises, packages, and curatorial dispatches.'
    ),
    robots: 'noindex, follow',
    canonicalPath: '/search',
    includeHreflang: false,
  });

  return (
    <div>
      <PageHero
        overline={t('search_page_overline', 'Universal Catalog Search')}
        title={t('search_page_title', 'Discover Egypt')}
        subtitle={t(
          'search_page_subtitle',
          'Search across all destinations, private tours, luxury Nile cruises, packages, and curatorial dispatches.'
        )}
        imageUrl={PAGE_COVERS.search.url}
        imageAlt={PAGE_COVERS.search.alt}
        objectPosition={PAGE_COVERS.search.objectPosition}
      />

      <section style={{ padding: '4rem 0 6rem', background: 'var(--color-bg-primary)' }}>
        <Container size="standard">
          <h2 className="sr-only">{t('search_results_heading', 'Search Results')}</h2>
          <SearchFeature />
        </Container>
      </section>
    </div>
  );
}
