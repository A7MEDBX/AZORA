import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container, Accordion } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildFaqPageGraph } from '@/utils/structuredData';
import styles from './Faq.module.css';

export default function FaqPage() {
  const { language, t } = useLanguage();

  usePageMeta({
    title: t('faq_hero_title', 'Frequently Asked Questions'),
    description: t(
      'faq_hero_subtitle',
      'Everything you need to know about planning, booking, and experiencing bespoke luxury journeys across Egypt.'
    )
  });

  const faqs = useMemo(
    () =>
      [1, 2, 3, 4, 5].map((num) => ({
        question: t(`faq_q${num}`),
        answer: t(`faq_a${num}`),
      })),
    [t]
  );

  const faqSchema = useMemo(
    () =>
      buildFaqPageGraph({
        faqs,
        lang: language,
        homeLabel: t('nav_home', 'Home'),
        faqLabel: t('faq_hero_title', 'Frequently Asked Questions'),
      }),
    [faqs, language, t]
  );
  useJsonLd('page-schema', faqSchema);

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline={t('faq_hero_overline', 'Essential Information')}
        title={t('faq_hero_title', 'Frequently Asked Questions')}
        subtitle={t(
          'faq_hero_subtitle',
          'Everything you need to know about planning, booking, and experiencing bespoke luxury journeys across Egypt.'
        )}
        imageUrl={PAGE_COVERS.faq.url}
        imageAlt={PAGE_COVERS.faq.alt}
        objectPosition={PAGE_COVERS.faq.objectPosition}
      />

      {/* Accordion Section */}
      <section className={styles.faqSection}>
        <Container size="narrow">
          <Accordion items={faqs} defaultOpenIndex={0} />
        </Container>
      </section>
    </div>
  );
}
