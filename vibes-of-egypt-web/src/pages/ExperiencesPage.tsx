import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { fetchExperiences } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useProgressiveList } from '@/hooks/useProgressiveList';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { ExperienceCard } from '@/components/cards';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildCollectionPageGraph } from '@/utils/structuredData';
import { getLocalizedValue } from '@/utils/localize';
import styles from './Experiences.module.css';

export default function ExperiencesPage() {
  const { language, t } = useLanguage();
  const { data: experiences, isLoading } = useAsyncData(
    () => fetchExperiences({ lang: language }),
    [language],
    []
  );

  usePageMeta({
    title: t('page_experiences_title', 'Bespoke Egyptian Experiences'),
    description: t(
      'page_experiences_subtitle',
      'Beyond traditional sight-seeing: float in hot air balloons over Luxor at dawn, dive pristine Red Sea coral walls, and savor royal Bedouin dinners under the Sinai stars.'
    )
  });

  const list = experiences || [];
  const { visibleItems, hasMore, sentinelRef } = useProgressiveList(list, 30, 30);

  const collectionSchema = useMemo(
    () =>
      buildCollectionPageGraph({
        path: '/experiences',
        name: t('page_experiences_title', 'Bespoke Egyptian Experiences'),
        description: t(
          'page_experiences_subtitle',
          'Beyond traditional sight-seeing: float in hot air balloons over Luxor at dawn, dive pristine Red Sea coral walls, and savor royal Bedouin dinners under the Sinai stars.'
        ),
        items: list.map((exp) => ({
          name: getLocalizedValue(exp, 'title', language),
          path: `/experiences/${exp.slug || exp.id}`,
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
        overline={t('page_experiences_overline', 'Unforgettable Sensations')}
        title={t('page_experiences_title', 'Bespoke Egyptian Experiences')}
        subtitle={t(
          'page_experiences_subtitle',
          'Beyond traditional sight-seeing: float in hot air balloons over Luxor at dawn, dive pristine Red Sea coral walls, and savor royal Bedouin dinners under the Sinai stars.'
        )}
        imageUrl={PAGE_COVERS.experiences.url}
        imageAlt={PAGE_COVERS.experiences.alt}
        objectPosition={PAGE_COVERS.experiences.objectPosition}
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          <h2 className="sr-only">{t('page_experiences_title', 'Bespoke Egyptian Experiences')}</h2>
          {isLoading && list.length === 0 ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : list.length > 0 ? (
            <>
              <div className={styles.experiencesGrid}>
                {visibleItems.map(exp => (
                  <ExperienceCard key={exp.id} experience={exp} />
                ))}
              </div>
              {hasMore && <div ref={sentinelRef} aria-hidden="true" style={{ height: 1 }} />}
            </>
          ) : (
            <EmptyState
              icon="✨"
              title={t('page_experiences_empty_title', 'No Experiences Available')}
              description={t(
                'page_experiences_empty_desc',
                'Curated Egyptian experiences will appear here shortly.'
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
