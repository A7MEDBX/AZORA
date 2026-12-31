import React from 'react';
import { useParams } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { fetchPackageBySlug, fetchReviews } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { PackageDetailTemplate } from '@/templates';
import { PageHero } from '@/components/common/PageHero';
import { DetailNotFound } from '@/components/common/DetailNotFound';

export default function PackageDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language, t } = useLanguage();
  const { data: pkg, isLoading } = useAsyncData(
    () => (slug ? fetchPackageBySlug(slug, language) : Promise.resolve(null)),
    [slug, language],
    null
  );
  const { data: reviews } = useAsyncData(
    () => (slug ? fetchReviews({ targetType: 'package', targetId: slug, lang: language }) : Promise.resolve([])),
    [slug, language],
    []
  );

  if (!pkg && !isLoading) {
    return (
      <DetailNotFound
        title={t('notfound_package_title', 'Package Expedition Not Found')}
        description={t(
          'notfound_package_desc',
          'This multi-day package itinerary could not be located.'
        )}
        ctaLabel={t('notfound_package_cta', '← Return to All Packages')}
        ctaTo="/packages"
      />
    );
  }

  if (isLoading || !pkg) {
    return <PageHero variant="detail" align="start" isLoading />;
  }

  return <PackageDetailTemplate packageData={pkg} reviews={reviews} />;
}
