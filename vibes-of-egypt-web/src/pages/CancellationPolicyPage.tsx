import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildBreadcrumbListSchema } from '@/utils/structuredData';

const sectionCardStyle: React.CSSProperties = {
  background: 'var(--color-bg-secondary, #FAF7F0)',
  border: '1px solid rgba(201, 154, 67, 0.25)',
  borderRadius: '14px',
  padding: '1.75rem 2rem',
};

const headingStyle: React.CSSProperties = {
  fontFamily: 'var(--font-heading)',
  color: 'var(--color-midnight-black)',
  marginBottom: '0.85rem',
  fontSize: '1.35rem',
};

const listStyle: React.CSSProperties = {
  paddingInlineStart: '1.35rem',
  marginTop: '0.6rem',
  display: 'flex',
  flexDirection: 'column',
  gap: '0.65rem',
};

export default function CancellationPolicyPage() {
  const { language, t } = useLanguage();

  usePageMeta({
    title: t('cancel_title', 'Cancellation & Refund Policy'),
    description: t('cancel_subtitle'),
  });

  const breadcrumbs = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbListSchema(
          [
            { name: t('nav_home', 'Home'), path: '/' },
            { name: t('cancel_title', 'Cancellation & Refund Policy'), path: '/cancellation-policy' },
          ],
          language
        ),
      ],
    }),
    [language, t]
  );
  useJsonLd('page-schema', breadcrumbs);

  return (
    <div>
      <PageHero
        overline={t('cancel_overline', 'Binding Booking Terms & Refund Schedule')}
        title={t('cancel_title', 'Cancellation & Refund Policy')}
        subtitle={t('cancel_subtitle')}
        imageUrl={PAGE_COVERS.cancellationPolicy.url}
        imageAlt={PAGE_COVERS.cancellationPolicy.alt}
        objectPosition={PAGE_COVERS.cancellationPolicy.objectPosition}
      />

      <section style={{ padding: '4rem 0 6rem', background: 'var(--color-bg-primary)' }}>
        <Container size="narrow">
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.75rem',
              lineHeight: 1.75,
              color: 'var(--color-gray-700)',
            }}
          >
            {/* Binding Policy Notice */}
            <div
              style={{
                background: 'rgba(201, 154, 67, 0.1)',
                borderInlineStart: '4px solid var(--color-egyptian-gold, #C99A43)',
                borderRadius: '10px',
                padding: '1.15rem 1.4rem',
                color: 'var(--color-midnight-black)',
                fontWeight: 500,
              }}
            >
              {t('cancel_notice_banner')}
            </div>

            {/* 1. Non-Refundable Booking Deposit & Administrative Fee */}
            <div style={sectionCardStyle}>
              <h2 style={headingStyle}>{t('cancel_h1')}</h2>
              <p>{t('cancel_p1')}</p>
              <ul style={listStyle}>
                <li>
                  <strong>{t('cancel_s1_li1_strong')}</strong> {t('cancel_s1_li1_text')}
                </li>
                <li>
                  <strong>{t('cancel_s1_li2_strong')}</strong> {t('cancel_s1_li2_text')}
                </li>
              </ul>
            </div>

            {/* 2. Standard Multi-Day Packages, Nile Cruises & Tours (Non-Peak Season) */}
            <div style={sectionCardStyle}>
              <h2 style={headingStyle}>{t('cancel_h2')}</h2>
              <ul style={listStyle}>
                <li>
                  <strong>{t('cancel_li1_strong')}</strong> {t('cancel_li1_text')}
                </li>
                <li>
                  <strong>{t('cancel_li2_strong')}</strong> {t('cancel_li2_text')}
                </li>
                <li>
                  <strong>{t('cancel_li3_strong')}</strong> {t('cancel_li3_text')}
                </li>
                <li>
                  <strong>{t('cancel_li4_strong')}</strong> {t('cancel_li4_text')}
                </li>
              </ul>
            </div>

            {/* 3. Peak Seasons */}
            <div style={sectionCardStyle}>
              <h2 style={headingStyle}>{t('cancel_h3_peak')}</h2>
              <ul style={listStyle}>
                <li>
                  <strong>{t('cancel_peak_li1_strong')}</strong> {t('cancel_peak_li1_text')}
                </li>
                <li>
                  <strong>{t('cancel_peak_li2_strong')}</strong> {t('cancel_peak_li2_text')}
                </li>
                <li>
                  <strong>{t('cancel_peak_li3_strong')}</strong> {t('cancel_peak_li3_text')}
                </li>
              </ul>
            </div>

            {/* 4. Private Day Tours & Signature Experiences */}
            <div style={sectionCardStyle}>
              <h2 style={headingStyle}>{t('cancel_h4_day')}</h2>
              <ul style={listStyle}>
                <li>
                  <strong>{t('cancel_day_li1_strong')}</strong> {t('cancel_day_li1_text')}
                </li>
                <li>
                  <strong>{t('cancel_day_li2_strong')}</strong> {t('cancel_day_li2_text')}
                </li>
                <li>
                  <strong>{t('cancel_day_li3_strong')}</strong> {t('cancel_day_li3_text')}
                </li>
              </ul>
            </div>

            {/* 5. Strictly Non-Refundable Components */}
            <div style={sectionCardStyle}>
              <h2 style={headingStyle}>{t('cancel_h5_nonref')}</h2>
              <p>{t('cancel_p5_nonref')}</p>
            </div>

            {/* 6. Unused Services, Force Majeure & Travel Insurance */}
            <div style={sectionCardStyle}>
              <h2 style={headingStyle}>{t('cancel_h3')}</h2>
              <p style={{ marginBottom: '0.85rem' }}>{t('cancel_p3')}</p>
              <p style={{ fontWeight: 600, color: 'var(--color-midnight-black)' }}>
                {t('cancel_p6_insurance')}
              </p>
            </div>

            {/* Cross-link to Terms & Contact */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1rem',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '0.5rem',
                borderTop: '1px solid rgba(201, 154, 67, 0.25)',
                fontSize: '0.95rem',
              }}
            >
              <Link
                to="/terms-and-conditions"
                style={{ color: 'var(--color-egyptian-gold)', fontWeight: 600, textDecoration: 'underline' }}
              >
                {t('terms_title', 'Terms & Conditions')}
              </Link>
              <a
                href="mailto:info@vibesofegypt.com"
                style={{ color: 'var(--color-egyptian-gold)', fontWeight: 600 }}
              >
                info@vibesofegypt.com
              </a>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
