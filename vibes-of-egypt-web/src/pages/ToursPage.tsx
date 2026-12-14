import React from 'react';
import { fetchTours } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { TourCard } from '@/components/cards';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Tours.module.css';

export default function ToursPage() {
  const { data: tours, isLoading } = useAsyncData(() => fetchTours(), [], []);

  usePageMeta({
    title: 'Curated Private Tours & Expeditions',
    description:
      'Immerse yourself in world history with private day excursions and multi-day guided expeditions led by licensed Egyptologist historians.'
  });

  const list = tours || [];

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline="Accredited Egyptologist Guidance"
        title="Curated Private Tours"
        subtitle="Immerse yourself in monumental history with bespoke private journeys led by Egyptologist guides, featuring climate-controlled transport and skip-the-line VIP privileges."
        imageUrl={PAGE_COVERS.tours.url}
        imageAlt={PAGE_COVERS.tours.alt}
        objectPosition={PAGE_COVERS.tours.objectPosition}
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
