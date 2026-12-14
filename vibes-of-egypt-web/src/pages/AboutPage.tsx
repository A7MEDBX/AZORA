import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { USE_MOCK_DATA } from '@/api/client';
import { teamMembers, reviews as mockReviews } from '@/data/about';
import { fetchReviews } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { usePageMeta } from '@/hooks/usePageMeta';
import { formatLocalizedDate } from '@/utils/localize';
import styles from './About.module.css';

export default function AboutPage() {
  const { language, t } = useLanguage();
  const { data: reviews } = useAsyncData(
    () => fetchReviews({ lang: language }),
    [language],
    USE_MOCK_DATA ? mockReviews : []
  );

  usePageMeta({
    title: t('about_hero_title', 'About Us & Our Heritage'),
    description: t(
      'about_hero_subtitle',
      'Founded on a passion for ancient Egyptian history and contemporary ultra-luxury hospitality, we bridge centuries of civilization with tailored white-glove traveler care.'
    )
  });

  const localizedTeam = teamMembers.map((member, idx) => ({
    ...member,
    role: t(`about_team${idx + 1}_role`, member.role),
    bio: t(`about_team${idx + 1}_bio`, member.bio),
  }));

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline={t('about_hero_overline', 'The Story of Vibes of Egypt')}
        title={t('about_hero_title', 'About Us & Our Heritage')}
        subtitle={t(
          'about_hero_subtitle',
          'Founded on a passion for ancient Egyptian history and contemporary ultra-luxury hospitality, we bridge centuries of civilization with tailored white-glove traveler care.'
        )}
        imageUrl={PAGE_COVERS.about.url}
        imageAlt={PAGE_COVERS.about.alt}
        objectPosition={PAGE_COVERS.about.objectPosition}
      />

      {/* Main Narrative */}
      <section className={styles.contentSection}>
        <Container size="standard" className={styles.narrativeGrid}>
          <div className={styles.narrativeText}>
            <span className={styles.sectionOverline}>{t('about_who_overline', 'Who We Are')}</span>
            <h2 className={styles.sectionHeading}>
              {t('about_who_heading', 'Guardians of Egyptian Hospitality')}
            </h2>
            <p className={styles.paragraph}>
              {t(
                'about_p1',
                'At Vibes of Egypt, we believe travel should not merely be about ticking off monuments. It is an emotional dialogue with humanity’s earliest architects, astronomers, and artists.'
              )}
            </p>
            <p className={styles.paragraph}>
              {t(
                'about_p2',
                'Our founders—a collective of distinguished Egyptologists and veteran bespoke travel architects—set out to craft a platform where every single itinerary is entirely private, culturally enriching, and executed with uncompromising precision.'
              )}
            </p>
            <p className={styles.paragraph}>
              {t(
                'about_p3',
                'From accessing the private chamber beneath the Great Pyramid to chartering traditional twin-masted Dahabiyas away from mass-tourism routes, our guests encounter Egypt the way kings and scholars once did.'
              )}
            </p>
          </div>

          <div className={styles.statsCard}>
            <div className={styles.statBox}>
              <span className={styles.statNum}>100%</span>
              <span className={styles.statLabel}>{t('about_stat1', 'Licensed Egyptologists')}</span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statNum}>19+</span>
              <span className={styles.statLabel}>{t('about_stat2', 'Egyptian Destinations')}</span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statNum}>4.9/5</span>
              <span className={styles.statLabel}>{t('about_stat3', 'Traveler Satisfaction')}</span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statNum}>24/7</span>
              <span className={styles.statLabel}>{t('about_stat4', 'Concierge Availability')}</span>
            </div>
          </div>
        </Container>
      </section>

      {/* Pillars / Values Section */}
      <section className={styles.valuesSection}>
        <Container size="standard">
          <div className={styles.valuesHeader}>
            <span className={styles.sectionOverline}>
              {t('about_values_overline', 'Our Core Values')}
            </span>
            <h2 className={styles.sectionHeading}>
              {t('about_values_heading', 'The Vibes of Egypt Distinction')}
            </h2>
          </div>

          <div className={styles.valuesGrid}>
            <div className={styles.valueCard}>
              <div className={styles.valueIcon}>💎</div>
              <h3 className={styles.valueTitle}>{t('about_val1_title', 'Authentic Luxury')}</h3>
              <p className={styles.valueDesc}>
                {t(
                  'about_val1_desc',
                  'True luxury is access, privacy, and time. We create spaces for contemplative wonder without the rush of commercial tour buses.'
                )}
              </p>
            </div>
            <div className={styles.valueCard}>
              <div className={styles.valueIcon}>📜</div>
              <h3 className={styles.valueTitle}>{t('about_val2_title', 'Academic Rigor')}</h3>
              <p className={styles.valueDesc}>
                {t(
                  'about_val2_desc',
                  'Every guide holds university credentials in Egyptology. We bring hieroglyphs and tomb frescoes alive with accurate storytelling.'
                )}
              </p>
            </div>
            <div className={styles.valueCard}>
              <div className={styles.valueIcon}>🌍</div>
              <h3 className={styles.valueTitle}>{t('about_val3_title', 'Sustainable Heritage')}</h3>
              <p className={styles.valueDesc}>
                {t(
                  'about_val3_desc',
                  'We empower local artisans, Nubian community cooperatives, and support monument conservation projects across Upper Egypt.'
                )}
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Curatorial & Flotilla Team */}
      <section className={styles.teamSection}>
        <Container size="standard">
          <div className={styles.teamHeader}>
            <span className={styles.sectionOverline}>{t('about_team_overline', 'The Curators')}</span>
            <h2 className={styles.sectionHeading}>
              {t('about_team_heading', 'Leadership & Egyptology Directorate')}
            </h2>
            <p className={styles.paragraph}>
              {t(
                'about_team_intro',
                'Our leadership team combines academic scholarship, fluvial navigation mastery, and Swiss-grade luxury concierge expertise.'
              )}
            </p>
          </div>

          <div className={styles.teamGrid}>
            {localizedTeam.map(member => (
              <div key={member.id} className={styles.teamCard}>
                <img src={member.image} alt={member.name} className={styles.teamImg} loading="lazy" />
                <div className={styles.teamBody}>
                  <h3 className={styles.teamName}>{member.name}</h3>
                  <span className={styles.teamRole}>{member.role}</span>
                  <p className={styles.teamBio}>{member.bio}</p>
                  <div className={styles.qualList}>
                    {member.qualifications.map((q, idx) => (
                      <span key={idx} className={styles.qualItem}>
                        ✦ {q}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Guest Reviews & Endorsements */}
      <section className={styles.reviewsSection}>
        <Container size="standard">
          <div className={styles.reviewsHeader}>
            <span className={styles.sectionOverline} style={{ color: 'var(--color-egyptian-gold)' }}>
              {t('about_reviews_overline', 'Traveler Testimonials')}
            </span>
            <h2 className={styles.reviewsTitle}>
              {t('about_reviews_heading', 'Acclaim from Discerning Travelers')}
            </h2>
            <p className={styles.reviewsSubtitle}>
              {t(
                'about_reviews_subtitle',
                'Reflections from international guests who journeyed through Egypt with our private curators.'
              )}
            </p>
          </div>

          <div className={styles.reviewsGrid}>
            {reviews.map(review => (
              <div key={review.id} className={styles.reviewCard}>
                <div className={styles.stars}>{'★'.repeat(review.rating)}</div>
                <blockquote className={styles.reviewQuote}>&ldquo;{review.text}&rdquo;</blockquote>
                <div>
                  <div className={styles.reviewAuthor}>{review.author}</div>
                  <div className={styles.reviewMeta}>
                    {review.location} • {formatLocalizedDate(review.date, language)}
                  </div>
                  <div className={styles.reviewTrip}>
                    {t('about_expedition_label', 'Expedition:')} {review.tourOrCruiseName}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </div>
  );
}
