import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchSpecialOffers } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import { buildCollectionPageGraph } from '@/utils/structuredData';
import type { SpecialOffer } from '@/types';
import styles from './SpecialOffers.module.css';

function getOfferTargetUrl(offer: SpecialOffer): string {
  switch (offer.targetType) {
    case 'tour':
      return `/tours/${offer.slug}`;
    case 'package':
      return `/packages/${offer.slug}`;
    case 'cruise':
      return `/nile-cruises/${offer.slug}`;
    default:
      return `/experiences/${offer.slug}`;
  }
}

export default function SpecialOffersPage() {
  const { language, t, localizePath } = useLanguage();
  usePageMeta({
    title: t('page_offers_title', 'Special Seasonal Offers'),
    description: t(
      'page_offers_subtitle',
      'Curated promotional opportunities for early bookings, seasonal Dahabiya charters, and complimentary domestic flights.'
    )
  });

  const { data: offers, isLoading } = useAsyncData(
    () => fetchSpecialOffers(language),
    [language],
    []
  );

  const collectionSchema = useMemo(
    () =>
      buildCollectionPageGraph({
        path: '/special-offers',
        name: t('page_offers_title', 'Special Seasonal Offers'),
        description: t(
          'page_offers_subtitle',
          'Curated promotional opportunities for early bookings, seasonal Dahabiya charters, and complimentary domestic flights.'
        ),
        items: (offers || []).map((offer) => ({
          name: getLocalizedValue(offer, 'title', language),
          path: getOfferTargetUrl(offer),
        })),
        lang: language,
        homeLabel: t('nav_home', 'Home'),
      }),
    [offers, language, t]
  );
  useJsonLd('page-schema', collectionSchema);

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline={t('page_offers_overline', 'Limited Availability')}
        title={t('page_offers_title', 'Special Seasonal Offers')}
        subtitle={t(
          'page_offers_subtitle',
          'Curated promotional opportunities for early bookings, seasonal Dahabiya charters, and complimentary domestic flights.'
        )}
        imageUrl={PAGE_COVERS.specialOffers.url}
        imageAlt={PAGE_COVERS.specialOffers.alt}
        objectPosition={PAGE_COVERS.specialOffers.objectPosition}
      />

      {/* Offers Grid */}
      <section className={styles.catalogSection}>
        <Container size="standard">
          <h2 className="sr-only">{t('page_offers_title', 'Special Seasonal Offers')}</h2>
          {isLoading && offers.length === 0 ? (
            <CardGridSkeleton count={3} columns={3} />
          ) : offers.length > 0 ? (
            <div className={styles.grid}>
              {offers.map(offer => {
                const offerTitle = getLocalizedValue(offer, 'title', language);
                const offerDesc = getLocalizedValue(offer, 'description', language);
                const offerDiscount = getLocalizedValue(offer, 'discount', language);
                const offerBadge = getLocalizedValue(offer, 'badge', language);
                const offerCategory = getLocalizedValue(offer, 'category', language);
                return (
                  <article key={offer.id} className={styles.card}>
                    <div className={styles.imageWrap}>
                      <img
                        {...buildResponsiveImageProps(offer.image, 'card')}
                        width={640}
                        height={400}
                        alt={offerTitle}
                        className={styles.cardImg}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className={styles.promoBadge}>
                        {offerDiscount || offerBadge || t('page_offers_badge_fallback', 'Special Offer')}
                      </span>
                    </div>
                    <div className={styles.cardBody}>
                      <span className={styles.categoryTag}>{offerCategory}</span>
                      <h3 className={styles.title}>{offerTitle}</h3>
                      <p className={styles.overview}>{offerDesc}</p>
                      <div className={styles.cardFooter}>
                        <div>
                          <span className={styles.originalPrice}>${offer.originalPrice}</span>
                          <span className={styles.currentPrice}>${offer.discountedPrice}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <Link
                            to={localizePath(getOfferTargetUrl(offer))}
                            className={styles.btn}
                            style={{ background: 'transparent', border: '1px solid var(--color-gray-300)', color: 'var(--color-midnight-black)' }}
                          >
                            {t('btn_details', 'Details')}
                          </Link>
                          <Link
                            to={localizePath(`/plan-your-trip?type=${encodeURIComponent(offer.targetType)}&slug=${encodeURIComponent(offer.slug)}`)}
                            className={styles.btn}
                          >
                            {t('btn_claim_offer', 'Claim Offer')}
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : !isLoading ? (
            <EmptyState
              icon="✨"
              title={t('page_offers_empty_title', 'No Active Special Offers')}
              description={t(
                'page_offers_empty_desc',
                'Our seasonal privileges are currently being refreshed. Explore our curated packages and private tours.'
              )}
              actionText={t('btn_explore_packages', 'Explore Packages')}
              actionTo="/packages"
            />
          ) : null}
        </Container>
      </section>
    </div>
  );
}
