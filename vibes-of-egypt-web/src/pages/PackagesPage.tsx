import React from 'react';
import { USE_MOCK_DATA } from '@/api/client';
import { packages as mockPackages } from '@/lib/catalog';
import { fetchPackages } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, PageBanner, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PackageCard } from '@/components/cards';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Packages.module.css';

export default function PackagesPage() {
  const { data: packages, isLoading } = useAsyncData(
    () => fetchPackages(),
    [],
    USE_MOCK_DATA ? mockPackages : []
  );

  usePageMeta({
    title: 'Luxury Travel Packages & All-Inclusive Itineraries',
    description:
      'End-to-end luxury itineraries combining Cairo, Nile Cruises, Abu Simbel, and Red Sea resorts with five-star accommodations and private Egyptologist guides.'
  });

  const list = packages || [];

  return (
    <div className={styles.pageWrap}>
      <PageBanner
        overline="Seamless Multi-Day Expeditions"
        title="Comprehensive Tour Packages"
        subtitle="End-to-end luxury itineraries combining Cairo, Nile Cruises, Abu Simbel, and Red Sea resorts with five-star accommodations and private Egyptologist guides."
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          {isLoading && list.length === 0 ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : list.length > 0 ? (
            <div className={styles.packagesGrid}>
              {list.map(pkg => (
                <PackageCard key={pkg.id} pkg={pkg} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="🧳"
              title="No Packages Available"
              description="Multi-day signature packages will appear here shortly."
              actionText="Search All Journeys"
              actionTo="/search"
            />
          )}
        </Container>
      </section>
    </div>
  );
}
