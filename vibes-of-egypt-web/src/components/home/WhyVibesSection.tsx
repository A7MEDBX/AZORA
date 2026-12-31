import React from 'react';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { useLanguage } from '@/context/LanguageContext';
import styles from './WhyVibesSection.module.css';

interface IconProps {
  className?: string;
  strokeWidth?: number;
  'aria-hidden'?: boolean;
}

const CompassIcon: React.FC<IconProps> = ({ className, strokeWidth = 1.75 }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </svg>
);

const HeadphonesIcon: React.FC<IconProps> = ({ className, strokeWidth = 1.75 }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
  </svg>
);

const SlidersIcon: React.FC<IconProps> = ({ className, strokeWidth = 1.75 }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="21" x2="14" y1="4" y2="4" />
    <line x1="10" x2="3" y1="4" y2="4" />
    <line x1="21" x2="12" y1="12" y2="12" />
    <line x1="8" x2="3" y1="12" y2="12" />
    <line x1="21" x2="16" y1="20" y2="20" />
    <line x1="12" x2="3" y1="20" y2="20" />
    <line x1="14" x2="14" y1="2" y2="6" />
    <line x1="8" x2="8" y1="10" y2="14" />
    <line x1="16" x2="16" y1="18" y2="22" />
  </svg>
);

interface PillarItem {
  id: string;
  step: string;
  titleKey: string;
  titleDefault: string;
  descKey: string;
  descDefault: string;
  tagKey: string;
  tagDefault: string;
  Icon: React.ComponentType<IconProps>;
}

const PILLARS: PillarItem[] = [
  {
    id: 'value',
    step: '01',
    titleKey: 'why_vibes_pillar1_title',
    titleDefault: 'Egyptologist-Led Depth & Value',
    descKey: 'why_vibes_pillar1_desc',
    descDefault:
      'Explore Cairo’s Great Pyramids, the Grand Egyptian Museum, Luxor’s royal valleys, and Aswan’s Nile temples with licensed historians—paired with handpicked 5-star stays and transparent pricing.',
    tagKey: 'why_vibes_pillar1_tag',
    tagDefault: '21+ Destinations · Transparent Pricing',
    Icon: CompassIcon,
  },
  {
    id: 'concierge',
    step: '02',
    titleKey: 'why_vibes_pillar2_title',
    titleDefault: '24/7 Cairo Concierge & VIP Care',
    descKey: 'why_vibes_pillar2_desc',
    descDefault:
      'From private airport meet-and-assist and domestic flight coordination to late-evening dining reservations, our Luxor-based specialists stay connected with you every mile across Egypt.',
    tagKey: 'why_vibes_pillar2_tag',
    tagDefault: 'Cairo Desk · VIP Airport Meet & Assist',
    Icon: HeadphonesIcon,
  },
  {
    id: 'flexibility',
    step: '03',
    titleKey: 'why_vibes_pillar3_title',
    titleDefault: 'Bespoke Routes at Your Pace',
    descKey: 'why_vibes_pillar3_desc',
    descDefault:
      'Zero rushed group buses. Whether you choose a private wooden Nile Dahabiya, a White Desert stargazing camp, or Red Sea yacht days in Hurghada and Sharm, every hour adapts to you.',
    tagKey: 'why_vibes_pillar3_tag',
    tagDefault: 'Private Tours · Dahabiyas & Desert Camps',
    Icon: SlidersIcon,
  },
];

export const WhyVibesSection: React.FC = () => {
  const { t } = useLanguage();

  return (
    <section
      className={styles.section}
      aria-labelledby="why-vibes-heading"
    >
      <Container size="standard" className={styles.container}>
        <Reveal>
          <header className={styles.header}>
            <div className={styles.eyebrowRow}>
              <span className={styles.eyebrowLine} aria-hidden="true" />
              <span className={styles.eyebrow}>
                {t('why_vibes_eyebrow', 'The Vibes of Egypt Promise')}
              </span>
              <span className={styles.eyebrowLine} aria-hidden="true" />
            </div>

            <h2 id="why-vibes-heading" className={styles.heading}>
              {t('why_vibes_heading', 'Crafted for Unforgettable Egyptian Journeys')}
            </h2>

            <p className={styles.subtitle}>
              {t(
                'why_vibes_subtitle',
                'From iconic Nile voyages and private archaeological days to desert oases and Red Sea retreats, every Vibes of Egypt itinerary unites authentic local expertise with effortless luxury.'
              )}
            </p>
          </header>
        </Reveal>

        <div className={styles.pillarsStage}>
          {/* Subtle curved dashed travel-route connector (desktop only) */}
          <svg
            className={styles.routeSvg}
            viewBox="0 0 1120 180"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 60 112 C 230 22, 370 152, 560 86 C 750 20, 890 148, 1060 68"
              stroke="url(#vibesRouteGold)"
              strokeWidth="2"
              strokeDasharray="6 8"
              strokeLinecap="round"
            />
            <circle cx="186" cy="74" r="5" fill="#c99a43" fillOpacity="0.52" />
            <circle cx="186" cy="74" r="10.5" stroke="#c99a43" strokeOpacity="0.26" strokeWidth="1.5" />
            <circle cx="560" cy="86" r="5.5" fill="#c99a43" fillOpacity="0.6" />
            <circle cx="560" cy="86" r="11.5" stroke="#c99a43" strokeOpacity="0.28" strokeWidth="1.5" />
            <circle cx="934" cy="100" r="5" fill="#c99a43" fillOpacity="0.52" />
            <circle cx="934" cy="100" r="10.5" stroke="#c99a43" strokeOpacity="0.26" strokeWidth="1.5" />
            <defs>
              <linearGradient id="vibesRouteGold" x1="60" y1="90" x2="1060" y2="90" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#c99a43" stopOpacity="0.14" />
                <stop offset="25%" stopColor="#c99a43" stopOpacity="0.62" />
                <stop offset="50%" stopColor="#b07d25" stopOpacity="0.72" />
                <stop offset="75%" stopColor="#c99a43" stopOpacity="0.62" />
                <stop offset="100%" stopColor="#c99a43" stopOpacity="0.14" />
              </linearGradient>
            </defs>
          </svg>

          <div className={styles.grid}>
            {PILLARS.map((pillar, idx) => {
              const IconComponent = pillar.Icon;
              return (
                <Reveal key={pillar.id} delayMs={idx * 120} className={styles.revealItem}>
                  <article className={styles.card}>
                    <span className={styles.cardTopAccent} aria-hidden="true" />
                    <span className={styles.stepIndex} aria-hidden="true">
                      {pillar.step}
                    </span>

                    <div className={styles.iconBadge}>
                      <IconComponent className={styles.icon} strokeWidth={1.75} aria-hidden />
                    </div>

                    <h3 className={styles.cardTitle}>
                      {t(pillar.titleKey, pillar.titleDefault)}
                    </h3>

                    <p className={styles.cardDesc}>
                      {t(pillar.descKey, pillar.descDefault)}
                    </p>

                    <span className={styles.cardTag}>
                      {t(pillar.tagKey, pillar.tagDefault)}
                    </span>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
};
