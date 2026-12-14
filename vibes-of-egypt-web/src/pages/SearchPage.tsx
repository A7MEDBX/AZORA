import React from 'react';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { SearchFeature } from '@/features/search';
import { usePageMeta } from '@/hooks/usePageMeta';

export default function SearchPage() {
  usePageMeta({
    title: 'Search Our Catalog of Journeys & Sanctuaries',
    description:
      'Search across all 19 Egyptian destinations, private tours, luxury Nile cruises, packages, and curatorial dispatches.'
  });

  return (
    <div>
      <PageHero
        overline="Universal Catalog Search"
        title="Discover Egypt"
        subtitle="Search across all destinations, private tours, luxury Nile cruises, packages, and curatorial dispatches."
        imageUrl={PAGE_COVERS.search.url}
        imageAlt={PAGE_COVERS.search.alt}
        objectPosition={PAGE_COVERS.search.objectPosition}
      />

      <section style={{ padding: '4rem 0 6rem', background: 'var(--color-bg-primary)' }}>
        <Container size="standard">
          <SearchFeature />
        </Container>
      </section>
    </div>
  );
}
