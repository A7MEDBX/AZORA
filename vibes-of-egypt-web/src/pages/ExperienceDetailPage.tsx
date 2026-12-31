import React from 'react';
import { useParams } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchExperienceBySlug, fetchReviews } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ExperienceDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';
import { DetailNotFound } from '@/components/common/DetailNotFound';

export default function ExperienceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();
  const { data: experience, isLoading } = useAsyncData(
    () => (slug ? fetchExperienceBySlug(slug, language) : Promise.resolve(null)),
    [slug, language],
    null
  );
  const { data: reviews } = useAsyncData(
    () => (slug ? fetchReviews({ targetType: 'experience', targetId: slug, lang: language }) : Promise.resolve([])),
    [slug, language],
    []
  );

  if (!experience && !isLoading) {
    return (
      <DetailNotFound
        title={t('notfound_experience_title', 'Experience Not Found')}
        description={t('notfound_experience_desc', 'This curated encounter could not be located.')}
        ctaLabel={t('notfound_experience_cta', '← Return to All Experiences')}
        ctaTo="/experiences"
      />
    );
  }

  if (isLoading || !experience) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  return <ExperienceDetailTemplate experience={experience} reviews={reviews} />;
}
