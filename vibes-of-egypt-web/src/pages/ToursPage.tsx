import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { fetchTours } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useProgressiveList } from '@/hooks/useProgressiveList';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { TourCard } from '@/components/cards';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildCollectionPageGraph } from '@/utils/structuredData';
import { getLocalizedValue } from '@/utils/localize';
import styles from './Tours.module.css';

export default function ToursPage() {
  const { language, t } = useLanguage();
  const { data: tours, isLoading } = useAsyncData(
    () => fetchTours({ lang: language }),
    [language],
    []
  );

  usePageMeta({
    title: t('page_tours_title', 'Curated Private Tours'),
    description: t(
      'page_tours_subtitle',
      'Immerse yourself in monumental history with bespoke private journeys led by Egyptologist guides, featuring climate-controlled transport and skip-the-line VIP privileges.'
    )
  });

  const list = tours || [];
  const { visibleItems, hasMore, sentinelRef } = useProgressiveList(list, 30, 30);

  const collectionSchema = useMemo(
    () =>
      buildCollectionPageGraph({
        path: '/tours',
        name: t('page_tours_title', 'Curated Private Tours'),
        description: t(
          'page_tours_subtitle',
          'Immerse yourself in monumental history with bespoke private journeys led by Egyptologist guides, featuring climate-controlled transport and skip-the-line VIP privileges.'
        ),
        items: list.map((tour) => ({
          name: getLocalizedValue(tour, 'title', language),
          path: `/tours/${tour.slug || tour.id}`,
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
        overline={t('page_tours_overline', 'Accredited Egyptologist Guidance')}
        title={t('page_tours_title', 'Curated Private Tours')}
        subtitle={t(
          'page_tours_subtitle',
          'Immerse yourself in monumental history with bespoke private journeys led by Egyptologist guides, featuring climate-controlled transport and skip-the-line VIP privileges.'
        )}
        imageUrl={PAGE_COVERS.tours.url}
        imageAlt={PAGE_COVERS.tours.alt}
        objectPosition={PAGE_COVERS.tours.objectPosition}
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          <h2 className="sr-only">{t('page_tours_title', 'Curated Private Tours')}</h2>
          {isLoading && list.length === 0 ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : list.length > 0 ? (
            <>
              <div className={styles.toursGrid}>
                {visibleItems.map(tour => (
                  <TourCard key={tour.id} tour={tour} />
                ))}
              </div>
              {hasMore && <div ref={sentinelRef} aria-hidden="true" style={{ height: 1 }} />}
            </>
          ) : (
            <EmptyState
              icon="🗺️"
              title={t('page_tours_empty_title', 'No Private Tours Available')}
              description={t(
                'page_tours_empty_desc',
                'Our curated private tours will appear here shortly. You can also explore all journeys using the Filter page.'
              )}
              actionText={t('page_tours_empty_cta', 'Open Filter')}
              actionTo="/filter"
            />
          )}
        </Container>
      </section>
    </div>
  );
}
