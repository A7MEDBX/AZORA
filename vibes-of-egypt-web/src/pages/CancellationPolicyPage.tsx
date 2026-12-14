import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';

export default function CancellationPolicyPage() {
  const { t } = useLanguage();

  usePageMeta({
    title: t('cancel_title', 'Cancellation & Refund Policy'),
    description: t('cancel_subtitle')
  });

  return (
    <div>
      <PageHero
        overline={t('cancel_overline', 'Guest Assurance & Flex Rights')}
        title={t('cancel_title', 'Cancellation & Refund Policy')}
        subtitle={t('cancel_subtitle')}
        imageUrl={PAGE_COVERS.cancellationPolicy.url}
        imageAlt={PAGE_COVERS.cancellationPolicy.alt}
        objectPosition={PAGE_COVERS.cancellationPolicy.objectPosition}
      />

      <section style={{ padding: '4rem 0 6rem', background: 'var(--color-bg-primary)' }}>
        <Container size="narrow">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', lineHeight: 1.7, color: 'var(--color-gray-700)' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('cancel_h1')}
              </h2>
              <p>{t('cancel_p1')}</p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('cancel_h2')}
              </h2>
              <ul style={{ paddingLeft: '1.25rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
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

            <div>
              <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-midnight-black)', marginBottom: '0.75rem' }}>
                {t('cancel_h3')}
              </h2>
              <p>{t('cancel_p3')}</p>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
