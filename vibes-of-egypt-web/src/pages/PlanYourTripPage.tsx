import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { TripPlanner } from '@/features/trip-planner';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildBreadcrumbListSchema } from '@/utils/structuredData';
import styles from './PlanYourTrip.module.css';

export default function PlanYourTripPage() {
  const { language, t } = useLanguage();

  usePageMeta({
    title: t('btn_plan_trip', 'Plan Your Journey'),
    description: t(
      'planner_hero_subtitle',
      'Collaborate with our senior Egyptologist curators to design an entirely custom private voyage tailored to your personal rhythm and curiosities.'
    )
  });

  const breadcrumbSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbListSchema(
          [
            { name: t('nav_home', 'Home'), path: '/' },
            { name: t('btn_plan_trip', 'Plan Your Journey'), path: '/plan-your-trip' },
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
        overline={t('planner_hero_overline', 'Bespoke Travel Atelier')}
        title={t('btn_plan_trip', 'Plan Your Journey')}
        subtitle={t(
          'planner_hero_subtitle',
          'Collaborate with our senior Egyptologist curators to design an entirely custom private voyage tailored to your personal rhythm and curiosities.'
        )}
        imageUrl={PAGE_COVERS.planYourTrip.url}
        imageAlt={PAGE_COVERS.planYourTrip.alt}
        objectPosition={PAGE_COVERS.planYourTrip.objectPosition}
      />

      <section className={styles.plannerSection}>
        <Container size="narrow">
          <h2 className="sr-only">{t('planner_hero_overline', 'Bespoke Travel Atelier')}</h2>
          <TripPlanner />
        </Container>
      </section>
    </div>
  );
}
