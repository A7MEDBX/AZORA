import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchJournalArticleBySlug, fetchJournalArticles } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ArticleDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';

export default function JournalDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();
  const { data: article, isLoading } = useAsyncData(
    () => (slug ? fetchJournalArticleBySlug(slug, language) : Promise.resolve(null)),
    [slug, language],
    null
  );
  const { data: allArticles } = useAsyncData(
    () => fetchJournalArticles({ lang: language }),
    [language],
    []
  );

  if (!article && !isLoading) {
    return (
      <div style={{ padding: '8rem 2rem', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', marginBottom: '1rem' }}>
          {t('notfound_article_title', 'Dispatch Not Found')}
        </h2>
        <p style={{ color: 'var(--color-gray-600)', marginBottom: '1.5rem' }}>
          {t('notfound_article_desc', 'This journal article could not be located in our archives.')}
        </p>
        <Link
          to="/journal"
          style={{
            display: 'inline-block',
            background: 'var(--color-egyptian-gold)',
            color: 'var(--color-midnight-black)',
            fontWeight: 700,
            padding: '0.75rem 1.75rem',
            borderRadius: '9999px'
          }}
        >
          {t('notfound_article_cta', '← Return to Journal')}
        </Link>
      </div>
    );
  }

  if (isLoading || !article) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  const relatedArticles = allArticles.filter(a => a.id !== article.id);

  return <ArticleDetailTemplate article={article} relatedArticles={relatedArticles} />;
}
