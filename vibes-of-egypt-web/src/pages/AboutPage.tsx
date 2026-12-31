import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { Container, ImageGallery } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import {
  ABOUT_CONTENT,
  ABOUT_MEDIA,
  type AboutCommitment,
  type AboutLocale,
  type AboutMediaConfig,
  type AboutPageCopy,
  type AboutPillar,
  type AboutRegion,
} from '@/data/aboutContent';
import { fetchSitePage } from '@/services/sitePageService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildBreadcrumbListSchema } from '@/utils/structuredData';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './About.module.css';

function renderPillarIcon(id: AboutPillar['id']) {
  switch (id) {
    case 'curation':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
      );
    case 'guides':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          <path d="M9 7h6" />
          <path d="M9 11h6" />
        </svg>
      );
    case 'fleet':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 20c2 0 3-1 5-1s3 1 5 1 3-1 5-1 3 1 5 1" />
          <path d="M4 16l2 2h12l2-2-2-4H6l-2 4z" />
          <path d="M12 4v8" />
          <path d="M12 4l6 6h-6" />
        </svg>
      );
    case 'care':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
  }
}

function renderCommitmentIcon(id: AboutCommitment['id']) {
  switch (id) {
    case 'artisans':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l2.4 4.8L20 8.6l-4 3.9.9 5.5L12 15.4 7.1 18l.9-5.5-4-3.9 5.6-.8L12 3z" />
        </svg>
      );
    case 'hosts':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'reefs':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12c2.2-2.2 4.3-2.2 6.5 0s4.3 2.2 6.5 0 4.3-2.2 7 0" />
          <path d="M2 17c2.2-2.2 4.3-2.2 6.5 0s4.3 2.2 6.5 0 4.3-2.2 7 0" />
          <path d="M2 7c2.2-2.2 4.3-2.2 6.5 0s4.3 2.2 6.5 0 4.3-2.2 7 0" />
        </svg>
      );
    case 'monuments':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 20h18" />
          <path d="M12 4L4 20h16L12 4z" />
          <path d="M12 4v16" />
        </svg>
      );
  }
}

export default function AboutPage() {
  const { language, t } = useLanguage();
  const fallbackLocale: AboutLocale = language === 'ar' ? 'ar' : 'en';
  const isRtl = language === 'ar';

  const { data: remotePage } = useAsyncData(
    () => fetchSitePage<AboutPageCopy, AboutMediaConfig>('about', language),
    [language],
    null
  );

  const copy: AboutPageCopy = remotePage?.content ?? ABOUT_CONTENT[fallbackLocale];
  const media: AboutMediaConfig = {
    ...ABOUT_MEDIA,
    ...(remotePage?.media ?? {}),
    regionImages: {
      ...ABOUT_MEDIA.regionImages,
      ...(remotePage?.media?.regionImages ?? {}),
    },
    galleryStrip:
      remotePage?.media?.galleryStrip && remotePage.media.galleryStrip.length > 0
        ? remotePage.media.galleryStrip
        : ABOUT_MEDIA.galleryStrip,
  };

  const [selectedRegion, setSelectedRegion] = useState<'all' | AboutRegion['id']>('all');

  usePageMeta({
    title: copy.meta.title,
    description: copy.meta.description,
  });

  const aboutBreadcrumbs = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbListSchema(
          [
            { name: t('nav_home', 'Home'), path: '/' },
            { name: t('nav_about', 'About Us'), path: '/about' },
          ],
          language
        ),
      ],
    }),
    [language, t]
  );
  useJsonLd('page-schema', aboutBreadcrumbs);

  const visibleRegions =
    selectedRegion === 'all'
      ? copy.regions.items
      : copy.regions.items.filter((region) => region.id === selectedRegion);

  const galleryItems = media.galleryStrip.map((src, idx) => ({
    src,
    alt: copy.gallery?.captions?.[idx] || copy.hero.title,
    caption: copy.gallery?.captions?.[idx],
  }));

  return (
    <div className={styles.pageWrap} dir={isRtl ? 'rtl' : 'ltr'}>
      {/* 1. Editorial Hero Banner */}
      <PageHero
        overline={copy.hero.overline}
        title={copy.hero.title}
        subtitle={copy.hero.subtitle}
        imageUrl={PAGE_COVERS.about.url}
        imageAlt={PAGE_COVERS.about.alt}
        objectPosition={PAGE_COVERS.about.objectPosition}
      />

      {/* Trust & Credentials Ribbon */}
      <div className={styles.trustRibbon}>
        <Container size="standard">
          <ul className={styles.trustRibbonList}>
            {copy.trustBar.map((item) => (
              <li key={item.id} className={styles.trustRibbonItem}>
                <span className={styles.trustDot} aria-hidden="true">
                  ✦
                </span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </Container>
      </div>

      {/* 2. Brand Story & Philosophy */}
      <section className={styles.storySection}>
        <Container size="standard">
          <div className={styles.storyGrid}>
            <div className={styles.storyContent}>
              <span className={styles.sectionOverline}>{copy.story.overline}</span>
              <h2 className={styles.sectionHeading}>{copy.story.heading}</h2>

              <div className={styles.storyParagraphs}>
                {copy.story.paragraphs.map((paragraph, idx) => (
                  <p key={idx} className={styles.paragraph}>
                    {paragraph}
                  </p>
                ))}
              </div>

              <blockquote className={styles.editorialQuote}>
                <p className={styles.editorialQuoteText}>{copy.story.quote}</p>
                <footer className={styles.editorialQuoteFooter}>
                  {copy.story.quoteAttribution}
                </footer>
              </blockquote>

              <ul className={styles.storyHighlights}>
                {copy.story.highlights.map((item) => (
                  <li key={item} className={styles.storyHighlightItem}>
                    <span className={styles.goldDiamond} aria-hidden="true">
                      ✦
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <figure className={styles.editorialMediaFrame}>
              <div className={styles.editorialImageWrap}>
                <img
                  {...buildResponsiveImageProps(media.storyFeature, 'card')}
                  width={640}
                  height={480}
                  alt={copy.story.imageAlt}
                  className={styles.editorialImage}
                  loading="lazy"
                  decoding="async"
                />
                <span className={styles.floatingMediaBadge}>{copy.story.imageBadge}</span>
              </div>
              <figcaption className={styles.editorialCaption}>
                {copy.story.imageCaption}
              </figcaption>
            </figure>
          </div>
        </Container>
      </section>

      {/* 3. Mission, Vision & Guest Promise */}
      <section className={styles.ethosSection}>
        <Container size="standard">
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.metricsOverline}>{copy.ethos.overline}</span>
            <h2 className={styles.ethosSectionHeading}>{copy.ethos.heading}</h2>
          </div>

          <div className={styles.ethosGrid}>
            {copy.ethos.items.map((item) => (
              <article key={item.id} className={styles.ethosCard}>
                <span className={styles.ethosTag}>{item.tag}</span>
                <h3 className={styles.ethosTitle}>{item.title}</h3>
                <p className={styles.ethosDesc}>{item.description}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* 4. How We Craft Your Journey (4-Step Process) */}
      <section className={styles.processSection}>
        <Container size="standard">
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionOverline}>{copy.process.overline}</span>
            <h2 className={styles.sectionHeading}>{copy.process.heading}</h2>
            <p className={styles.sectionLead}>{copy.process.subtitle}</p>
          </div>

          <ol className={styles.processGrid}>
            {copy.process.steps.map((step) => (
              <li key={step.number} className={styles.processCard}>
                <span className={styles.processStepNum}>{step.number}</span>
                <h3 className={styles.processTitle}>{step.title}</h3>
                <p className={styles.processDesc}>{step.description}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 5. Key Brand Pillars (4 Structured Cards) */}
      <section className={styles.pillarsSection}>
        <Container size="standard">
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionOverline}>{copy.pillars.overline}</span>
            <h2 className={styles.sectionHeading}>{copy.pillars.heading}</h2>
            <p className={styles.sectionLead}>{copy.pillars.subtitle}</p>
          </div>

          <div className={styles.pillarsGrid}>
            {copy.pillars.items.map((pillar) => (
              <article key={pillar.id} className={styles.pillarCard}>
                <div className={styles.pillarTop}>
                  <span className={styles.pillarIconBox}>{renderPillarIcon(pillar.id)}</span>
                  <span className={styles.pillarNumber}>{pillar.number}</span>
                </div>
                <h3 className={styles.pillarTitle}>{pillar.title}</h3>
                <p className={styles.pillarDesc}>{pillar.description}</p>
                <div className={styles.pillarStandard}>
                  <span className={styles.goldDiamond} aria-hidden="true">
                    ✦
                  </span>
                  <span>{pillar.standard}</span>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* 6. Moments Across Egypt — Editorial Photo Gallery */}
      {copy.gallery && galleryItems.length > 0 && (
        <section className={styles.gallerySection}>
          <Container size="standard">
            <div className={styles.sectionHeaderCenter}>
              <span className={styles.sectionOverline}>{copy.gallery.overline}</span>
              <h2 className={styles.sectionHeading}>{copy.gallery.heading}</h2>
              <p className={styles.sectionLead}>{copy.gallery.subtitle}</p>
            </div>
            <ImageGallery images={galleryItems} alt={copy.gallery.heading} />
          </Container>
        </section>
      )}

      {/* 7. Who Travels With Us (4 Traveler Profiles) */}
      <section className={styles.travelersSection}>
        <Container size="standard">
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionOverline}>{copy.travelerStyles.overline}</span>
            <h2 className={styles.sectionHeading}>{copy.travelerStyles.heading}</h2>
            <p className={styles.sectionLead}>{copy.travelerStyles.subtitle}</p>
          </div>

          <div className={styles.travelersGrid}>
            {copy.travelerStyles.items.map((profile) => (
              <article key={profile.id} className={styles.travelerCard}>
                <span className={styles.regionTag}>{profile.tag}</span>
                <h3 className={styles.travelerTitle}>{profile.title}</h3>
                <p className={styles.travelerDesc}>{profile.description}</p>
                <ul className={styles.travelerPoints}>
                  {profile.highlights.map((pt) => (
                    <li key={pt} className={styles.travelerPoint}>
                      <span className={styles.goldDiamond} aria-hidden="true">
                        ✓
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* 7. Signature Journey Regions Covered */}
      <section className={styles.regionsSection}>
        <Container size="standard">
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionOverline}>{copy.regions.overline}</span>
            <h2 className={styles.sectionHeading}>{copy.regions.heading}</h2>
            <p className={styles.sectionLead}>{copy.regions.subtitle}</p>
          </div>

          <div className={styles.regionTabs} role="tablist" aria-label={copy.regions.heading}>
            <button
              type="button"
              role="tab"
              aria-selected={selectedRegion === 'all'}
              className={`${styles.regionTabBtn} ${
                selectedRegion === 'all' ? styles.regionTabBtnActive : ''
              }`}
              onClick={() => setSelectedRegion('all')}
            >
              {copy.regions.allTabLabel}
            </button>
            {copy.regions.items.map((region) => (
              <button
                key={region.id}
                type="button"
                role="tab"
                aria-selected={selectedRegion === region.id}
                className={`${styles.regionTabBtn} ${
                  selectedRegion === region.id ? styles.regionTabBtnActive : ''
                }`}
                onClick={() => setSelectedRegion(region.id)}
              >
                {region.title}
              </button>
            ))}
          </div>

          <div
            className={`${styles.regionsGrid} ${
              visibleRegions.length === 1 ? styles.regionsGridSingle : ''
            }`}
          >
            {visibleRegions.map((region) => (
              <article key={region.id} className={styles.regionCard}>
                <div className={styles.regionMediaWrap}>
                  <img
                    {...buildResponsiveImageProps(media.regionImages[region.id], 'card')}
                    width={640}
                    height={400}
                    alt={region.title}
                    className={styles.regionMediaImg}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className={styles.regionMediaScrim} aria-hidden="true" />
                  <span className={styles.regionFloatingTag}>{region.tag}</span>
                </div>
                <div className={styles.regionCardBody}>
                  <h3 className={styles.regionTitle}>{region.title}</h3>
                  <p className={styles.regionSummary}>{region.summary}</p>

                  <ul className={styles.placePills}>
                    {region.places.map((place) => (
                      <li key={place} className={styles.placePill}>
                        {place}
                      </li>
                    ))}
                  </ul>

                  <Link to={region.ctaHref} className={styles.regionCtaLink}>
                    <span>{region.ctaLabel}</span>
                    <span className={styles.arrowGlyph} aria-hidden="true">
                      {isRtl ? '←' : '→'}
                    </span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* 8. By the Numbers / Trust Strip */}
      <section className={styles.metricsSection} aria-label={copy.metrics.heading}>
        <Container size="standard">
          <div className={styles.metricsHeader}>
            <span className={styles.metricsOverline}>{copy.metrics.overline}</span>
            <h2 className={styles.metricsHeading}>{copy.metrics.heading}</h2>
          </div>

          <div className={styles.metricsStrip}>
            {copy.metrics.items.map((metric) => (
              <div key={metric.label} className={styles.metricItem}>
                <span className={styles.metricValue}>{metric.value}</span>
                <span className={styles.metricLabel}>{metric.label}</span>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* 9. Responsible Travel & Cultural Respect */}
      <section className={styles.responsibleSection}>
        <Container size="standard">
          <div className={styles.responsibleGrid}>
            <figure className={styles.editorialMediaFrame}>
              <div className={styles.editorialImageWrap}>
                <img
                  {...buildResponsiveImageProps(media.responsibleFeature, 'card')}
                  width={640}
                  height={480}
                  alt={copy.responsible.imageAlt}
                  className={styles.editorialImage}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <figcaption className={styles.editorialCaption}>
                {copy.responsible.imageCaption}
              </figcaption>
            </figure>

            <div className={styles.responsibleContent}>
              <span className={styles.sectionOverline}>{copy.responsible.overline}</span>
              <h2 className={styles.sectionHeading}>{copy.responsible.heading}</h2>
              <p className={styles.paragraph}>{copy.responsible.intro}</p>

              <div className={styles.commitmentsGrid}>
                {copy.responsible.commitments.map((item) => (
                  <div key={item.id} className={styles.commitmentCard}>
                    <span className={styles.commitmentIcon}>{renderCommitmentIcon(item.id)}</span>
                    <div>
                      <h3 className={styles.commitmentTitle}>{item.title}</h3>
                      <p className={styles.commitmentDesc}>{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 10. Cairo Headquarters & Direct Concierge Credentials */}
      <section className={styles.officeSection}>
        <Container size="standard">
          <div className={styles.officeCard}>
            <div className={styles.officeIntro}>
              <span className={styles.sectionOverline}>{copy.office.overline}</span>
              <h2 className={styles.sectionHeading}>{copy.office.heading}</h2>
              <p className={styles.paragraph}>{copy.office.description}</p>
              <div className={styles.officeBadgeRow}>
                <span className={styles.officeLicenseBadge}>{copy.office.licenseLabel}</span>
                <Link to="/contact" className={styles.officeContactLink}>
                  <span>{copy.office.contactCta}</span>
                  <span aria-hidden="true">{isRtl ? '←' : '→'}</span>
                </Link>
              </div>
            </div>

            <div className={styles.officeDetailsGrid}>
              <div className={styles.officeDetailItem}>
                <span className={styles.officeDetailLabel}>{copy.office.addressLabel}</span>
                <span className={styles.officeDetailValue}>{copy.office.addressValue}</span>
              </div>
              <div className={styles.officeDetailItem}>
                <span className={styles.officeDetailLabel}>{copy.office.phoneLabel}</span>
                <a href="tel:+201010004831" className={styles.officeDetailLink}>
                  +20 10 1000 4831
                </a>
              </div>
              <div className={styles.officeDetailItem}>
                <span className={styles.officeDetailLabel}>{copy.office.emailLabel}</span>
                <a href="mailto:info@vibesofegypt.com" className={styles.officeDetailLink}>
                  info@vibesofegypt.com
                </a>
              </div>
              <div className={styles.officeDetailItem}>
                <span className={styles.officeDetailLabel}>{copy.office.hoursLabel}</span>
                <span className={styles.officeDetailValue}>{copy.office.hoursValue}</span>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 11. Closing Call-to-Action */}
      <section className={styles.ctaSection}>
        <Container size="standard">
          <div className={styles.ctaCard}>
            <span className={styles.ctaOverline}>{copy.cta.overline}</span>
            <h2 className={styles.ctaHeading}>{copy.cta.heading}</h2>
            <p className={styles.ctaSubtitle}>{copy.cta.subtitle}</p>

            <div className={styles.ctaActions}>
              <Link to="/packages" className={styles.ctaBtnPrimary}>
                {copy.cta.packagesLabel}
              </Link>
              <Link to="/nile-cruises" className={styles.ctaBtnSecondary}>
                {copy.cta.cruisesLabel}
              </Link>
              <Link to="/plan-your-trip" className={styles.ctaBtnOutline}>
                {copy.cta.tailorMadeLabel}
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
