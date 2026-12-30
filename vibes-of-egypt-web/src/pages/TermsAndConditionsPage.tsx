import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';

export default function TermsAndConditionsPage() {
  const { t } = useLanguage();

  usePageMeta({
    title: t('terms_title', 'Terms & Conditions'),
    description: t('terms_subtitle')
  });

  return (
    <div>
      <PageHero
        overline={t('terms_overline', 'Legal & Service Agreement')}
        title={t('terms_title', 'Terms & Conditions')}
        subtitle={t('terms_subtitle')}
        imageUrl={PAGE_COVERS.termsAndConditions.url}
        imageAlt={PAGE_COVERS.termsAndConditions.alt}
        objectPosition={PAGE_COVERS.termsAndConditions.objectPosition}
      />

      <section style={{ padding: '4rem 0 6rem', background: 'var(--color-bg-primary)' }}>
        <Container size="narrow">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', lineHeight: 1.7, color: 'var(--color-gray-700)' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('terms_h1')}
              </h2>
              <p>{t('terms_p1')}</p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('terms_h2')}
              </h2>
              <p>{t('terms_p2')}</p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('terms_h3')}
              </h2>
              <p>{t('terms_p3')}</p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('terms_h4')}
              </h2>
              <p>{t('terms_p4')}</p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('terms_h5')}
              </h2>
              <p style={{ marginBottom: '0.75rem' }}>{t('terms_p5')}</p>
              <Link
                to="/cancellation-policy"
                style={{ color: 'var(--color-egyptian-gold)', fontWeight: 600, textDecoration: 'underline' }}
              >
                {t('cancel_title', 'Cancellation & Refund Policy')}
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
