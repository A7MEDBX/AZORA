import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { TripPlanner } from '@/features/trip-planner';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './PlanYourTrip.module.css';

export default function PlanYourTripPage() {
  const { t } = useLanguage();

  usePageMeta({
    title: t('btn_plan_trip', 'Plan Your Journey'),
    description: t(
      'planner_hero_subtitle',
      'Collaborate with our senior Egyptologist curators to design an entirely custom private voyage tailored to your personal rhythm and curiosities.'
    )
  });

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
          <TripPlanner />
        </Container>
      </section>
    </div>
  );
}
