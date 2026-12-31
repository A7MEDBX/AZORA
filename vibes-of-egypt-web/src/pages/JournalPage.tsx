import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { ArticleCard } from '@/components/cards';
import { fetchJournalArticles } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildCollectionPageGraph } from '@/utils/structuredData';
import { getLocalizedValue } from '@/utils/localize';
import styles from './Journal.module.css';

export default function JournalPage() {
  const { language, t } = useLanguage();
  const { data: articles, isLoading } = useAsyncData(
    () => fetchJournalArticles({ lang: language }),
    [language],
    []
  );

  usePageMeta({
    title: t('page_journal_title', 'Travel Journal & Magazine'),
    description: t(
      'page_journal_subtitle',
      'Essays, historical explorations, and insider guides authored by resident Egyptologists and bespoke travel curators.'
    )
  });

  const collectionSchema = useMemo(
    () =>
      buildCollectionPageGraph({
        path: '/journal',
        name: t('page_journal_title', 'Travel Journal & Magazine'),
        description: t(
          'page_journal_subtitle',
          'Essays, historical explorations, and insider guides authored by resident Egyptologists and bespoke travel curators.'
        ),
        items: (articles || []).map((art) => ({
          name: getLocalizedValue(art, 'title', language),
          path: `/journal/${art.slug || art.id}`,
        })),
        lang: language,
        homeLabel: t('nav_home', 'Home'),
      }),
    [articles, language, t]
  );
  useJsonLd('page-schema', collectionSchema);

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline={t('page_journal_overline', 'Stories & Insights')}
        title={t('page_journal_title', 'Travel Journal & Magazine')}
        subtitle={t(
          'page_journal_subtitle',
          'Essays, historical explorations, and insider guides authored by resident Egyptologists and bespoke travel curators.'
        )}
        imageUrl={PAGE_COVERS.journal.url}
        imageAlt={PAGE_COVERS.journal.alt}
        objectPosition={PAGE_COVERS.journal.objectPosition}
      />

      {/* Articles Grid */}
      <section className={styles.catalogSection}>
        <Container size="standard">
          <h2 className="sr-only">{t('page_journal_title', 'Travel Journal & Magazine')}</h2>
          {isLoading && (!articles || articles.length === 0) ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : (
            <div className={styles.articlesGrid}>
              {(articles || []).map(art => (
                <ArticleCard key={art.id} article={art} />
              ))}
            </div>
          )}
        </Container>
      </section>
    </div>
  );
}
