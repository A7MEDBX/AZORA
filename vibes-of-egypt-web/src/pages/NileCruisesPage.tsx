import React from 'react';
import { USE_MOCK_DATA } from '@/api/client';
import { cruises as mockCruises } from '@/lib/catalog';
import { fetchCruises } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, PageBanner, EmptyState, CardGridSkeleton } from '@/components/ui';
import { CruiseCard } from '@/components/cards';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Cruises.module.css';

export default function NileCruisesPage() {
  const { data: cruises, isLoading } = useAsyncData(
    () => fetchCruises(),
    [],
    USE_MOCK_DATA ? mockCruises : []
  );

  usePageMeta({
    title: 'Luxury Nile Cruises & Boutique Dahabiya Charters',
    description:
      'Sail the timeless Nile in utmost refinement. Choose between private traditional Dahabiya sailboats and ultra-luxury boutique cruisers.'
  });

  const list = cruises || [];

  return (
    <div className={styles.pageWrap}>
      <PageBanner
        overline="The Eternal River Voyage"
        title="Nile & Dahabiya Cruises"
        subtitle="Drift silently between Luxor and Aswan on handcrafted private Dahabiyas and five-star luxury cruisers, exploring ancient riverbank temples at sunrise and sunset."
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
