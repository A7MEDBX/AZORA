import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { fetchDestinations } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useProgressiveList } from '@/hooks/useProgressiveList';
import { Container, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { DestinationCard } from '@/components/cards';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildCollectionPageGraph } from '@/utils/structuredData';
import { getLocalizedValue } from '@/utils/localize';
import styles from './Destinations.module.css';

export default function DestinationsPage() {
  const { language, t } = useLanguage();
  const { data: destinations, isLoading } = useAsyncData(
    () => fetchDestinations(language),
    [language],
    []
  );

  usePageMeta({
    title: t('page_destinations_title', 'Destinations of Egypt'),
    description: t(
      'page_destinations_subtitle',
      'From the monumental Pyramids of Giza to the tranquil Nile cataracts of Aswan and the azure coral sanctuaries of the Red Sea.'
    )
  });

  const list = destinations || [];
  const { visibleItems, hasMore, sentinelRef } = useProgressiveList(list, 30, 30);

  const collectionSchema = useMemo(
    () =>
      buildCollectionPageGraph({
        path: '/destinations',
        name: t('page_destinations_title', 'Destinations of Egypt'),
        description: t(
          'page_destinations_subtitle',
          'From the monumental Pyramids of Giza to the tranquil Nile cataracts of Aswan and the azure coral sanctuaries of the Red Sea.'
        ),
        items: list.map((d) => ({
          name: getLocalizedValue(d, 'name', language),
          path: `/destinations/${d.slug || d.id}`,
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
        overline={t('page_destinations_overline', 'Visual Atlas of Antiquity')}
        title={t('page_destinations_title', 'Destinations of Egypt')}
        subtitle={t(
          'page_destinations_subtitle',
          'From the monumental Pyramids of Giza to the tranquil Nile cataracts of Aswan and the azure coral sanctuaries of the Red Sea.'
        )}
        imageUrl={PAGE_COVERS.destinations.url}
        imageAlt={PAGE_COVERS.destinations.alt}
        objectPosition={PAGE_COVERS.destinations.objectPosition}
      />

      {/* Grid of all destinations */}
      <section className={styles.catalogSection}>
        <Container size="standard">
          <h2 className="sr-only">{t('page_destinations_title', 'Destinations of Egypt')}</h2>
          {isLoading && (!destinations || destinations.length === 0) ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : (
            <>
              <div className={styles.destinationsGrid}>
                {visibleItems.map(dest => (
                  <DestinationCard key={dest.id} destination={dest} variant="editorial" />
                ))}
              </div>
              {hasMore && <div ref={sentinelRef} aria-hidden="true" style={{ height: 1 }} />}
            </>
          )}
        </Container>
      </section>
    </div>
  );
}
