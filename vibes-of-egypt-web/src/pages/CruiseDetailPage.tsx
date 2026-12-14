import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchCruiseBySlug, fetchCruises, fetchReviews } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { CruiseDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';

export default function CruiseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();
  const { data: cruise, isLoading } = useAsyncData(
    () => (slug ? fetchCruiseBySlug(slug, language) : Promise.resolve(null)),
    [slug, language],
    null
  );
  const { data: relatedList } = useAsyncData(
    () => (cruise ? fetchCruises({ type: cruise.cruiseType, lang: language }) : Promise.resolve([])),
    [cruise?.cruiseType, language],
    []
  );
  const { data: reviews } = useAsyncData(
    () => (slug ? fetchReviews({ targetType: 'cruise', targetId: slug, lang: language }) : Promise.resolve([])),
    [slug, language],
    []
  );

  if (!cruise && !isLoading) {
    return (
      <div style={{ padding: '8rem 2rem', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', marginBottom: '1rem' }}>
          {t('notfound_cruise_title', 'Cruise Vessel Not Found')}
        </h2>
        <p style={{ color: 'var(--color-gray-600)', marginBottom: '1.5rem' }}>
          {t('notfound_cruise_desc', 'The requested river vessel or sailing itinerary could not be found.')}
        </p>
        <Link
          to="/nile-cruises"
          style={{
            display: 'inline-block',
            background: 'var(--color-egyptian-gold)',
            color: 'var(--color-midnight-black)',
            fontWeight: 700,
            padding: '0.75rem 1.75rem',
            borderRadius: '9999px'
          }}
        >
          {t('notfound_cruise_cta', '← Return to All Nile Cruises')}
        </Link>
      </div>
    );
  }

  if (isLoading || !cruise) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  const relatedCruises = relatedList.filter(c => c.id !== cruise.id);

  return <CruiseDetailTemplate cruise={cruise} relatedCruises={relatedCruises} reviews={reviews} />;
}
