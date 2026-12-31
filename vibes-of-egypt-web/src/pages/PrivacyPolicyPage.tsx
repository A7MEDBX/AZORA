import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildBreadcrumbListSchema } from '@/utils/structuredData';

export default function PrivacyPolicyPage() {
  const { language, t } = useLanguage();

  usePageMeta({
    title: t('privacy_title', 'Privacy Charter & Data Policy'),
    description: t('privacy_subtitle')
  });

  const breadcrumbs = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbListSchema(
          [
            { name: t('nav_home', 'Home'), path: '/' },
            { name: t('privacy_title', 'Privacy Charter & Data Policy'), path: '/privacy-policy' },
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
        overline={t('privacy_overline', 'Legal & Guest Protection')}
        title={t('privacy_title', 'Privacy Charter & Data Policy')}
        subtitle={t('privacy_subtitle')}
        imageUrl={PAGE_COVERS.privacyPolicy.url}
        imageAlt={PAGE_COVERS.privacyPolicy.alt}
        objectPosition={PAGE_COVERS.privacyPolicy.objectPosition}
      />

      <section style={{ padding: '4rem 0 6rem', background: 'var(--color-bg-primary)' }}>
        <Container size="narrow">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', lineHeight: 1.7, color: 'var(--color-gray-700)' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('privacy_h1')}
              </h2>
              <p>{t('privacy_p1')}</p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('privacy_h2')}
              </h2>
              <p>{t('privacy_p2')}</p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('privacy_h3')}
              </h2>
              <p>{t('privacy_p3')}</p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('privacy_h4')}
              </h2>
              <p>
                {t('privacy_p4')}{' '}
                <a href="mailto:info@vibesofegypt.com" style={{ color: 'var(--color-egyptian-gold)', fontWeight: 600 }}>
                  info@vibesofegypt.com
                </a>.
              </p>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
