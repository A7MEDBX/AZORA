import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchPackageBySlug, fetchPackages, fetchReviews } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { PackageDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';

export default function PackageDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: pkg, isLoading } = useAsyncData(
    () => (slug ? fetchPackageBySlug(slug) : Promise.resolve(null)),
    [slug],
    null
  );
  const { data: categoryPackages } = useAsyncData(
    () => (pkg ? fetchPackages({ category: pkg.category }) : Promise.resolve([])),
    [pkg?.category],
    []
  );
  const { data: reviews } = useAsyncData(
    () => (slug ? fetchReviews({ targetType: 'package', targetId: slug }) : Promise.resolve([])),
    [slug],
    []
  );

  if (!pkg && !isLoading) {
    return (
      <div style={{ padding: '8rem 2rem', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', marginBottom: '1rem' }}>
          Package Expedition Not Found
        </h2>
        <p style={{ color: 'var(--color-gray-600)', marginBottom: '1.5rem' }}>
          This multi-day package itinerary could not be located.
        </p>
        <Link
          to="/packages"
          style={{
            display: 'inline-block',
            background: 'var(--color-egyptian-gold)',
            color: 'var(--color-midnight-black)',
            fontWeight: 700,
            padding: '0.75rem 1.75rem',
            borderRadius: '9999px'
          }}
        >
          ← Return to All Packages
        </Link>
      </div>
    );
  }

  if (isLoading || !pkg) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  const relatedPackages = categoryPackages.filter(p => p.id !== pkg.id);

  return <PackageDetailTemplate packageData={pkg} relatedPackages={relatedPackages} reviews={reviews} />;
}
