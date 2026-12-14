import React from 'react';
import { Link } from 'react-router-dom';
import { fetchSpecialOffers } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedValue } from '@/utils/localize';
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
  const { language } = useLanguage();
  usePageMeta({
    title: 'Exclusive Special Offers & Seasonal Privileges',
    description:
      'Curated promotional opportunities for early bookings, seasonal Dahabiya charters, and complimentary domestic flights.'
  });

  const { data: offers, isLoading } = useAsyncData(fetchSpecialOffers, [], []);

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline="Limited Availability"
        title="Special Seasonal Offers"
        subtitle="Curated promotional opportunities for early bookings, seasonal Dahabiya charters, and complementary domestic flights."
        imageUrl={PAGE_COVERS.specialOffers.url}
        imageAlt={PAGE_COVERS.specialOffers.alt}
        objectPosition={PAGE_COVERS.specialOffers.objectPosition}
      />

      {/* Offers Grid */}
      <section className={styles.catalogSection}>
        <Container size="standard">
          {isLoading && offers.length === 0 ? (
            <CardGridSkeleton count={3} columns={3} />
          ) : offers.length > 0 ? (
            <div className={styles.grid}>
              {offers.map(offer => {
                const offerTitle = getLocalizedValue(offer, 'title', language);
                const offerDesc = getLocalizedValue(offer, 'description', language);
                return (
                <article key={offer.id} className={styles.card}>
                  <div className={styles.imageWrap}>
                    <img
                      src={offer.image}
                      alt={offerTitle}
                      className={styles.cardImg}
                      loading="lazy"
                    />
                    <span className={styles.promoBadge}>
                      {offer.discount || offer.badge || 'Special Offer'}
                    </span>
                  </div>
                  <div className={styles.cardBody}>
                    <span className={styles.categoryTag}>{offer.category}</span>
                    <h3 className={styles.title}>{offerTitle}</h3>
                    <p className={styles.overview}>{offerDesc}</p>
                    <div className={styles.cardFooter}>
                      <div>
                        <span className={styles.originalPrice}>${offer.originalPrice}</span>
                        <span className={styles.currentPrice}>${offer.discountedPrice}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Link to={getOfferTargetUrl(offer)} className={styles.btn} style={{ background: 'transparent', border: '1px solid var(--color-gray-300)', color: 'var(--color-midnight-black)' }}>
                          Details
                        </Link>
                        <Link
                          to={`/plan-your-trip?type=${encodeURIComponent(offer.targetType)}&slug=${encodeURIComponent(offer.slug)}`}
                          className={styles.btn}
                        >
                          Claim Offer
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
              title="No Active Special Offers"
              description="Our seasonal privileges are currently being refreshed. Explore our curated packages and private tours."
              actionText="Explore Packages"
              actionTo="/packages"
            />
          ) : null}
        </Container>
      </section>
    </div>
  );
}
