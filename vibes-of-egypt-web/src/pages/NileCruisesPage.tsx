import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { fetchCruises } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useProgressiveList } from '@/hooks/useProgressiveList';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { CruiseCard } from '@/components/cards';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildCollectionPageGraph } from '@/utils/structuredData';
import { getLocalizedValue } from '@/utils/localize';
import styles from './Cruises.module.css';

export default function NileCruisesPage() {
  const { language, t } = useLanguage();
  const { data: cruises, isLoading } = useAsyncData(
    () => fetchCruises({ lang: language }),
    [language],
    []
  );

  usePageMeta({
    title: t('page_cruises_title', 'Nile & Dahabiya Cruises'),
    description: t(
      'page_cruises_subtitle',
      'Drift silently between Luxor and Aswan on handcrafted private Dahabiyas and five-star luxury cruisers, exploring ancient riverbank temples at sunrise and sunset.'
    )
  });

  const list = cruises || [];
  const { visibleItems, hasMore, sentinelRef } = useProgressiveList(list, 30, 30);

  const collectionSchema = useMemo(
    () =>
      buildCollectionPageGraph({
        path: '/nile-cruises',
        name: t('page_cruises_title', 'Nile & Dahabiya Cruises'),
        description: t(
          'page_cruises_subtitle',
          'Drift silently between Luxor and Aswan on handcrafted private Dahabiyas and five-star luxury cruisers, exploring ancient riverbank temples at sunrise and sunset.'
        ),
        items: list.map((c) => ({
          name: getLocalizedValue(c, 'title', language),
          path: `/nile-cruises/${c.slug || c.id}`,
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
        overline={t('page_cruises_overline', 'The Eternal River Voyage')}
        title={t('page_cruises_title', 'Nile & Dahabiya Cruises')}
        subtitle={t(
          'page_cruises_subtitle',
          'Drift silently between Luxor and Aswan on handcrafted private Dahabiyas and five-star luxury cruisers, exploring ancient riverbank temples at sunrise and sunset.'
        )}
        imageUrl={PAGE_COVERS.nileCruises.url}
        imageAlt={PAGE_COVERS.nileCruises.alt}
        objectPosition={PAGE_COVERS.nileCruises.objectPosition}
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          <h2 className="sr-only">{t('page_cruises_title', 'Nile & Dahabiya Cruises')}</h2>
          {isLoading && list.length === 0 ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : list.length > 0 ? (
            <>
              <div className={styles.cruisesGrid}>
                {visibleItems.map(cruise => (
                  <CruiseCard key={cruise.id} cruise={cruise} />
                ))}
              </div>
              {hasMore && <div ref={sentinelRef} aria-hidden="true" style={{ height: 1 }} />}
            </>
          ) : (
            <EmptyState
              icon="⛵"
              title={t('page_cruises_empty_title', 'No Cruises Available')}
              description={t(
                'page_cruises_empty_desc',
                'Our luxury Nile vessels and private Dahabiyas will appear here shortly.'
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
