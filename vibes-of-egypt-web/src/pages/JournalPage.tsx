import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { ArticleCard } from '@/components/cards';
import { fetchJournalArticles } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Journal.module.css';

export default function JournalPage() {
  const { t } = useLanguage();
  const { data: articles, isLoading } = useAsyncData(() => fetchJournalArticles(), [], []);

  usePageMeta({
    title: 'The Egyptian Travel Journal — Insights & Travel Guides',
    description:
      'Essays, historical explorations, seasonal guides, and insider tips authored by resident Egyptologists and luxury travel designers.'
  });

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline="Stories & Insights"
        title={`${t('nav_journal', 'Travel Journal')} & Magazine`}
        subtitle="Essays, historical explorations, and insider guides authored by resident Egyptologists and bespoke travel curators."
        imageUrl={PAGE_COVERS.journal.url}
        imageAlt={PAGE_COVERS.journal.alt}
        objectPosition={PAGE_COVERS.journal.objectPosition}
      />

      {/* Articles Grid */}
      <section className={styles.catalogSection}>
        <Container size="standard">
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
