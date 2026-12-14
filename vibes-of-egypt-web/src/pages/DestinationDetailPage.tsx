import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchDestinationBySlug } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { DestinationDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';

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
      <div style={{ padding: '8rem 2rem', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', marginBottom: '1rem' }}>
          {t('notfound_destination_title', 'Destination Lost Among the Sands')}
        </h2>
        <p style={{ color: 'var(--color-gray-600)', marginBottom: '1.5rem' }}>
          {t('notfound_destination_desc', 'We could not find the sanctuary or ancient site you were searching for.')}
        </p>
        <Link
          to="/destinations"
          style={{
            display: 'inline-block',
            background: 'var(--color-egyptian-gold)',
            color: 'var(--color-midnight-black)',
            fontWeight: 700,
            padding: '0.75rem 1.75rem',
            borderRadius: '9999px'
          }}
        >
          {t('notfound_destination_cta', '← Return to All Destinations')}
        </Link>
      </div>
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
