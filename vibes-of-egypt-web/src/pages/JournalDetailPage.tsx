import React from 'react';
import { useParams } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchJournalArticleBySlug, fetchJournalArticles } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ArticleDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';
import { DetailNotFound } from '@/components/common/DetailNotFound';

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
      <DetailNotFound
        title={t('notfound_article_title', 'Dispatch Not Found')}
        description={t(
          'notfound_article_desc',
          'This journal article could not be located in our archives.'
        )}
        ctaLabel={t('notfound_article_cta', '← Return to Journal')}
        ctaTo="/journal"
      />
    );
  }

  if (isLoading || !article) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  const relatedArticles = allArticles.filter(a => a.id !== article.id);

  return <ArticleDetailTemplate article={article} relatedArticles={relatedArticles} />;
}
