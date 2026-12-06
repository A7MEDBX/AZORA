import React from 'react';
import { USE_MOCK_DATA } from '@/api/client';
import { experiences as mockExperiences } from '@/lib/catalog';
import { fetchExperiences } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, PageBanner, EmptyState } from '@/components/ui';
import { ExperienceCard } from '@/components/cards';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Experiences.module.css';

export default function ExperiencesPage() {
  const { data: experiences } = useAsyncData(
    () => fetchExperiences(),
    [],
    USE_MOCK_DATA ? mockExperiences : []
  );

  usePageMeta({
    title: 'Signature Egyptian Experiences & Desert Safaris',
    description:
      'From sunrise hot air ballooning in Luxor to private White Desert stargazing camps, immerse yourself in hand-crafted Egyptian encounters.'
  });

  const list = experiences || [];

  return (
    <div className={styles.pageWrap}>
      <PageBanner
        overline="Unforgettable Sensations"
        title="Bespoke Egyptian Experiences"
        subtitle="Beyond traditional sight-seeing: float in hot air balloons over Luxor at dawn, dive pristine Red Sea coral walls, and savor royal Bedouin dinners under the Sinai stars."
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          {list.length > 0 ? (
            <div className={styles.experiencesGrid}>
              {list.map(exp => (
                <ExperienceCard key={exp.id} experience={exp} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="✨"
              title="No Experiences Available"
              description="Curated Egyptian experiences will appear here shortly."
              actionText="Search All Journeys"
              actionTo="/search"
            />
          )}
        </Container>
      </section>
    </div>
  );
}
