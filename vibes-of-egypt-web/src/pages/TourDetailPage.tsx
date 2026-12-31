import React from 'react';
import { useParams } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchTourBySlug, fetchReviews } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { TourDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';
import { DetailNotFound } from '@/components/common/DetailNotFound';

export default function TourDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();
  const { data: tour, isLoading } = useAsyncData(
    () => (slug ? fetchTourBySlug(slug, language) : Promise.resolve(null)),
    [slug, language],
    null
  );
  const { data: reviews } = useAsyncData(
    () => (slug ? fetchReviews({ targetType: 'tour', targetId: slug, lang: language }) : Promise.resolve([])),
    [slug, language],
    []
  );

  if (!tour && !isLoading) {
    return (
      <DetailNotFound
        title={t('notfound_tour_title', 'Tour Not Found')}
        description={t('notfound_tour_desc', 'This tour route may have been updated or moved.')}
        ctaLabel={t('notfound_tour_cta', '← Return to All Tours')}
        ctaTo="/tours"
      />
    );
  }

  if (isLoading || !tour) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  return <TourDetailTemplate tour={tour} reviews={reviews} />;
}
