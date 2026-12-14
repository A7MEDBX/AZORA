import React from 'react';
import { fetchExperiences } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { Container, EmptyState, CardGridSkeleton } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { ExperienceCard } from '@/components/cards';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './Experiences.module.css';

export default function ExperiencesPage() {
  const { data: experiences, isLoading } = useAsyncData(() => fetchExperiences(), [], []);

  usePageMeta({
    title: 'Signature Egyptian Experiences & Desert Safaris',
    description:
      'From sunrise hot air ballooning in Luxor to private White Desert stargazing camps, immerse yourself in hand-crafted Egyptian encounters.'
  });

  const list = experiences || [];

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline="Unforgettable Sensations"
        title="Bespoke Egyptian Experiences"
        subtitle="Beyond traditional sight-seeing: float in hot air balloons over Luxor at dawn, dive pristine Red Sea coral walls, and savor royal Bedouin dinners under the Sinai stars."
        imageUrl={PAGE_COVERS.experiences.url}
        imageAlt={PAGE_COVERS.experiences.alt}
        objectPosition={PAGE_COVERS.experiences.objectPosition}
      />

      <section className={styles.catalogSection}>
        <Container size="standard">
          {isLoading && list.length === 0 ? (
            <CardGridSkeleton count={6} columns={3} />
          ) : list.length > 0 ? (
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
