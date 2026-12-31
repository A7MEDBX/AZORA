import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { Container, SectionHeading } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { ArticleCard } from '@/components/cards';
import { fetchJournalArticles } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildBreadcrumbListSchema } from '@/utils/structuredData';
import styles from './TravelTips.module.css';

const TIP_KEYS = [
  { icon: '☀️', id: 'tip1' },
  { icon: '🛂', id: 'tip2' },
  { icon: '👗', id: 'tip3' },
  { icon: '💳', id: 'tip4' },
  { icon: '💧', id: 'tip5' },
  { icon: '📸', id: 'tip6' },
];

export default function TravelTipsPage() {
  const { language, t } = useLanguage();
  const { data: articles } = useAsyncData(
    () => fetchJournalArticles({ lang: language }),
    [language],
    []
  );

  usePageMeta({
    title: t('tips_hero_title', 'Egypt Travel & Tips'),
    description: t(
      'tips_hero_subtitle',
      'Everything you need to know before your journey—from seasonal timing and visa essentials to cultural etiquette and Egyptologist guides.'
    ),
  });

  const breadcrumbSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbListSchema(
          [
            { name: t('nav_home', 'Home'), path: '/' },
            { name: t('tips_hero_title', 'Egypt Travel & Tips'), path: '/travel-tips' },
          ],
          language
        ),
      ],
    }),
    [language, t]
  );
  useJsonLd('page-schema', breadcrumbSchema);

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline={t('tips_hero_overline', 'Insider Knowledge')}
        title={t('tips_hero_title', 'Egypt Travel & Tips')}
        subtitle={t(
          'tips_hero_subtitle',
          'Everything you need to know before your journey—from seasonal timing and visa essentials to cultural etiquette and Egyptologist guides.'
        )}
        imageUrl={PAGE_COVERS.travelTips.url}
        imageAlt={PAGE_COVERS.travelTips.alt}
        objectPosition={PAGE_COVERS.travelTips.objectPosition}
      />

      {/* Essential Travel Tips Grid */}
      <section className={styles.tipsSection}>
        <Container size="standard">
          <SectionHeading
            overline={t('tips_sec_overline', 'Before You Go')}
            title={t('tips_sec_title', 'Essential Egypt Travel Advice')}
            subtitle={t(
              'tips_sec_subtitle',
              'Practical wisdom curated by our resident Egyptologists and private travel designers.'
            )}
            align="center"
          />

          <div className={styles.tipsGrid}>
            {TIP_KEYS.map((tip) => (
              <article key={tip.id} className={styles.tipCard}>
                <div className={styles.tipHeader}>
                  <span className={styles.tipIcon}>{tip.icon}</span>
                  <span className={styles.tipCategory}>{t(`${tip.id}_cat`)}</span>
                </div>
                <h3 className={styles.tipTitle}>{t(`${tip.id}_title`)}</h3>
                <p className={styles.tipSummary}>{t(`${tip.id}_summary`)}</p>
                <ul className={styles.tipBullets}>
                  <li>{t(`${tip.id}_b1`)}</li>
                  <li>{t(`${tip.id}_b2`)}</li>
                  <li>{t(`${tip.id}_b3`)}</li>
                </ul>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* Editorial Guides & Articles */}
      {articles && articles.length > 0 && (
        <section className={styles.articlesSection}>
          <Container size="standard">
            <SectionHeading
              overline={t('tips_articles_overline', 'Travel Journal & Guides')}
              title={t('tips_articles_title', 'In-Depth Stories & Field Notes')}
              subtitle={t(
                'tips_articles_subtitle',
                'Explore deeper essays, historical primers, and destination playbooks.'
              )}
              align="center"
            />
            <div className={styles.articlesGrid}>
              {articles.map((art) => (
                <ArticleCard key={art.id} article={art} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Concierge CTA */}
      <section className={styles.ctaSection}>
        <Container size="standard">
          <div className={styles.ctaBox}>
            <h2 className={styles.ctaTitle}>
              {t('tips_cta_title', 'Have a Specific Question About Your Trip?')}
            </h2>
            <p className={styles.ctaText}>
              {t(
                'tips_cta_text',
                'Our Cairo-based travel designers are available to help with custom routes, family logistics, and seasonal timing.'
              )}
            </p>
            <div className={styles.ctaActions}>
              <Link to="/plan-your-trip" className={styles.primaryBtn}>
                {t('tips_cta_plan', 'Plan Your Custom Journey')}
              </Link>
              <Link to="/faq" className={styles.secondaryBtn}>
                {t('tips_cta_faq', 'Browse Full FAQ')}
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
