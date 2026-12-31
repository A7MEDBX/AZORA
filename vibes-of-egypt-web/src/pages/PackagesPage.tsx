import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { fetchPackages } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useProgressiveList } from '@/hooks/useProgressiveList';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PackageCard } from '@/components/cards';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildCollectionPageGraph } from '@/utils/structuredData';
import { getLocalizedValue } from '@/utils/localize';
import styles from './Packages.module.css';

export default function PackagesPage() {
  const { language, t } = useLanguage();
  const { data: packages, isLoading } = useAsyncData(
    () => fetchPackages({ lang: language }),
    [language],
    []
  );

  usePageMeta({
    title: t('page_packages_title', 'Comprehensive Tour Packages'),
    description: t(
      'page_packages_subtitle',
      'End-to-end luxury itineraries combining Cairo, Nile Cruises, Abu Simbel, and Red Sea resorts with five-star accommodations and private Egyptologist guides.'
    )
  });

  const list = packages || [];
  const { visibleItems, hasMore, sentinelRef } = useProgressiveList(list, 30, 30);

  const collectionSchema = useMemo(
    () =>
      buildCollectionPageGraph({
        path: '/packages',
        name: t('page_packages_title', 'Comprehensive Tour Packages'),
        description: t(
          'page_packages_subtitle',
          'End-to-end luxury itineraries combining Cairo, Nile Cruises, Abu Simbel, and Red Sea resorts with five-star accommodations and private Egyptologist guides.'
        ),
        items: list.map((pkg) => ({
          name: getLocalizedValue(pkg, 'title', language),
          path: `/packages/${pkg.slug || pkg.id}`,
        })),
        lang: language,
        homeLabel: t('nav_home', 'Home'),
      }),
    [list, language, t]
  );
  useJsonLd('page-schema', collectionSchema);

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline={t('page_packages_overline', 'Seamless Multi-Day Expeditions')}
        title={t('page_packages_title', 'Comprehensive Tour Packages')}
        subtitle={t(
          'page_packages_subtitle',
          'End-to-end luxury itineraries combining Cairo, Nile Cruises, Abu Simbel, and Red Sea resorts with five-star accommodations and private Egyptologist guides.'
        )}
        imageUrl={PAGE_COVERS.packages.url}
        imageAlt={PAGE_COVERS.packages.alt}
        objectPosition={PAGE_COVERS.packages.objectPosition}
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          <h2 className="sr-only">{t('page_packages_title', 'Comprehensive Tour Packages')}</h2>
          {isLoading && list.length === 0 ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : list.length > 0 ? (
            <>
              <div className={styles.packagesGrid}>
                {visibleItems.map(pkg => (
                  <PackageCard key={pkg.id} pkg={pkg} />
                ))}
              </div>
              {hasMore && <div ref={sentinelRef} aria-hidden="true" style={{ height: 1 }} />}
            </>
          ) : (
            <EmptyState
              icon="🧳"
              title={t('page_packages_empty_title', 'No Packages Available')}
              description={t(
                'page_packages_empty_desc',
                'Multi-day signature packages will appear here shortly.'
              )}
              actionText={t('page_packages_empty_cta', 'Search All Journeys')}
              actionTo="/search"
            />
          )}
        </Container>
      </section>
    </div>
  );
}
