import React from 'react';
import { useParams } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchDestinationBySlug } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { DestinationDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';
import { DetailNotFound } from '@/components/common/DetailNotFound';

export default function DestinationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();

  const { data, isLoading } = useAsyncData(
    () => (slug ? fetchDestinationBySlug(slug, language) : Promise.resolve(null)),
    [slug, language],
    null
  );

  if (!data && !isLoading) {
    return (
      <DetailNotFound
        title={t('notfound_destination_title', 'Destination Lost Among the Sands')}
        description={t(
          'notfound_destination_desc',
          'We could not find the sanctuary or ancient site you were searching for.'
        )}
        ctaLabel={t('notfound_destination_cta', '← Return to All Destinations')}
        ctaTo="/destinations"
      />
    );
  }

  if (isLoading || !data) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  return (
    <DestinationDetailTemplate
      destination={data.destination}
      relatedTours={data.relatedTours}
    />
  );
}
