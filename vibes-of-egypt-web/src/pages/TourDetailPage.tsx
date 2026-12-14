import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchTourBySlug, fetchTours, fetchReviews } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { TourDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';

export default function TourDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();
  const { data: tour, isLoading } = useAsyncData(
    () => (slug ? fetchTourBySlug(slug, language) : Promise.resolve(null)),
    [slug, language],
    null
  );
  const { data: categoryTours } = useAsyncData(
    () => (tour ? fetchTours({ category: tour.category, lang: language }) : Promise.resolve([])),
    [tour?.category, language],
    []
  );
  const { data: reviews } = useAsyncData(
    () => (slug ? fetchReviews({ targetType: 'tour', targetId: slug, lang: language }) : Promise.resolve([])),
    [slug, language],
    []
  );

  if (!tour && !isLoading) {
    return (
      <div style={{ padding: '8rem 2rem', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', marginBottom: '1rem' }}>
          {t('notfound_tour_title', 'Tour Not Found')}
        </h2>
        <p style={{ color: 'var(--color-gray-600)', marginBottom: '1.5rem' }}>
          {t('notfound_tour_desc', 'This tour route may have been updated or moved.')}
        </p>
        <Link
          to="/tours"
          style={{
            display: 'inline-block',
            background: 'var(--color-egyptian-gold)',
            color: 'var(--color-midnight-black)',
            fontWeight: 700,
            padding: '0.75rem 1.75rem',
            borderRadius: '9999px'
          }}
        >
          {t('notfound_tour_cta', '← Return to All Tours')}
        </Link>
      </div>
    );
  }

  if (isLoading || !tour) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  const relatedTours = categoryTours.filter(item => item.id !== tour.id);

  return <TourDetailTemplate tour={tour} relatedTours={relatedTours} reviews={reviews} />;
}
