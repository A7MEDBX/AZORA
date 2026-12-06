import React from 'react';
import { USE_MOCK_DATA } from '@/api/client';
import { tours as mockTours } from '@/lib/catalog';
import { fetchTours } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, PageBanner, EmptyState, CardGridSkeleton } from '@/components/ui';
import { TourCard } from '@/components/cards';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Tours.module.css';

export default function ToursPage() {
  const { data: tours, isLoading } = useAsyncData(
    () => fetchTours(),
    [],
    USE_MOCK_DATA ? mockTours : []
  );

  usePageMeta({
    title: 'Curated Private Tours & Expeditions',
    description:
      'Immerse yourself in world history with private day excursions and multi-day guided expeditions led by licensed Egyptologist historians.'
  });

  const list = tours || [];

  return (
    <div className={styles.pageWrap}>
      <PageBanner
        overline="Accredited Egyptologist Guidance"
        title="Curated Private Tours"
        subtitle="Immerse yourself in monumental history with bespoke private journeys led by Egyptologist guides, featuring climate-controlled transport and skip-the-line VIP privileges."
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          {isLoading && list.length === 0 ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : list.length > 0 ? (
            <div className={styles.toursGrid}>
              {list.map(tour => (
                <TourCard key={tour.id} tour={tour} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="🗺️"
              title="No Private Tours Available"
              description="Our curated private tours will appear here shortly. You can also explore all journeys using the Filter page."
              actionText="Open Filter"
              actionTo="/filter"
            />
          )}
        </Container>
      </section>
    </div>
  );
}
