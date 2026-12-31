import React from 'react';
import { useParams } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchCruiseBySlug, fetchReviews } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { CruiseDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';
import { DetailNotFound } from '@/components/common/DetailNotFound';

export default function CruiseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();
  const { data: cruise, isLoading } = useAsyncData(
    () => (slug ? fetchCruiseBySlug(slug, language) : Promise.resolve(null)),
    [slug, language],
    null
  );
  const { data: reviews } = useAsyncData(
    () => (slug ? fetchReviews({ targetType: 'cruise', targetId: slug, lang: language }) : Promise.resolve([])),
    [slug, language],
    []
  );

  if (!cruise && !isLoading) {
    return (
      <DetailNotFound
        title={t('notfound_cruise_title', 'Cruise Vessel Not Found')}
        description={t(
          'notfound_cruise_desc',
          'The requested river vessel or sailing itinerary could not be found.'
        )}
        ctaLabel={t('notfound_cruise_cta', '← Return to All Nile Cruises')}
        ctaTo="/nile-cruises"
      />
    );
  }

  if (isLoading || !cruise) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  return <CruiseDetailTemplate cruise={cruise} reviews={reviews} />;
}
