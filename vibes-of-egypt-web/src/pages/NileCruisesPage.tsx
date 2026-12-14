import React from 'react';
import { fetchCruises } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { CruiseCard } from '@/components/cards';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Cruises.module.css';

export default function NileCruisesPage() {
  const { data: cruises, isLoading } = useAsyncData(() => fetchCruises(), [], []);

  usePageMeta({
    title: 'Luxury Nile Cruises & Boutique Dahabiya Charters',
    description:
      'Sail the timeless Nile in utmost refinement. Choose between private traditional Dahabiya sailboats and ultra-luxury boutique cruisers.'
  });

  const list = cruises || [];

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline="The Eternal River Voyage"
        title="Nile & Dahabiya Cruises"
        subtitle="Drift silently between Luxor and Aswan on handcrafted private Dahabiyas and five-star luxury cruisers, exploring ancient riverbank temples at sunrise and sunset."
        imageUrl={PAGE_COVERS.nileCruises.url}
        imageAlt={PAGE_COVERS.nileCruises.alt}
        objectPosition={PAGE_COVERS.nileCruises.objectPosition}
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          {isLoading && list.length === 0 ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : list.length > 0 ? (
            <div className={styles.cruisesGrid}>
              {list.map(cruise => (
                <CruiseCard key={cruise.id} cruise={cruise} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="⛵"
              title="No Cruises Available"
              description="Our luxury Nile vessels and private Dahabiyas will appear here shortly."
              actionText="Search All Journeys"
              actionTo="/search"
            />
          )}
        </Container>
      </section>
    </div>
  );
}
