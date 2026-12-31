import React, { useEffect, useRef, useState } from 'react';
import { Container } from '@/components/ui/Container';
import { useLanguage } from '@/context/LanguageContext';
import styles from './StatsCounterSection.module.css';

interface IconProps {
  className?: string;
  strokeWidth?: number;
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

const UsersIcon: React.FC<IconProps> = ({ className, strokeWidth = 1.75 }) => (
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
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const MapPinIcon: React.FC<IconProps> = ({ className, strokeWidth = 1.75 }) => (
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
    <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

const StarIcon: React.FC<IconProps> = ({ className, strokeWidth = 1.75 }) => (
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
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

interface StatMetric {
  id: string;
  target: number;
  decimals: number;
  suffix: string;
  labelKey: string;
  labelDefault: string;
  Icon: React.ComponentType<IconProps>;
}

const STATS_METRICS: StatMetric[] = [
  {
    id: 'tours',
    target: 4000,
    decimals: 0,
    suffix: '+',
    labelKey: 'stats_tours_label',
    labelDefault: 'Successful Tours Completed',
    Icon: CompassIcon,
  },
  {
    id: 'travelers',
    target: 15000,
    decimals: 0,
    suffix: '+',
    labelKey: 'stats_travelers_label',
    labelDefault: 'Happy Global Travelers',
    Icon: UsersIcon,
  },
  {
    id: 'destinations',
    target: 21,
    decimals: 0,
    suffix: '+',
    labelKey: 'stats_destinations_label',
    labelDefault: 'Iconic Egyptian Destinations',
    Icon: MapPinIcon,
  },
  {
    id: 'rating',
    target: 4.9,
    decimals: 1,
    suffix: '/5',
    labelKey: 'stats_rating_label',
    labelDefault: 'Verified Guest Rating',
    Icon: StarIcon,
  },
];

const ANIMATION_DURATION_MS = 2400;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function formatMetricValue(value: number, decimals: number): string {
  if (decimals > 0) {
    return value.toFixed(decimals);
  }
  return Math.round(value).toLocaleString('en-US');
}

export const StatsCounterSection: React.FC = () => {
  const { t } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const numberRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [hasStarted, setHasStarted] = useState(false);

  const setFinalValues = () => {
    STATS_METRICS.forEach((metric, idx) => {
      const el = numberRefs.current[idx];
      if (el) {
        el.textContent = formatMetricValue(metric.target, metric.decimals);
      }
    });
  };

  useEffect(() => {
    if (typeof window === 'undefined') {
      setFinalValues();
      setHasStarted(true);
      return;
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setFinalValues();
      setHasStarted(true);
      return;
    }

    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setFinalValues();
      setHasStarted(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setHasStarted(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasStarted) return;

    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setFinalValues();
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    // Update counter text directly via refs to eliminate ~144 full-section React re-renders
    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawProgress = Math.min(1, elapsed / ANIMATION_DURATION_MS);
      const eased = easeOutCubic(rawProgress);

      STATS_METRICS.forEach((metric, idx) => {
        const el = numberRefs.current[idx];
        if (el) {
          const val = rawProgress < 1 ? metric.target * eased : metric.target;
          el.textContent = formatMetricValue(val, metric.decimals);
        }
      });

      if (rawProgress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [hasStarted]);

  return (
    <section
      ref={sectionRef}
      className={styles.band}
      aria-label={t('stats_section_aria', 'Vibes of Egypt by the Numbers')}
    >
      <Container size="standard">
        <div className={styles.card}>
          <div className={styles.glowAccent} aria-hidden="true" />
          <div className={styles.grid}>
            {STATS_METRICS.map((metric, idx) => {
              const IconComponent = metric.Icon;
              return (
                <div key={metric.id} className={styles.statItem}>
                  <div className={styles.iconWrap} aria-hidden="true">
                    <IconComponent className={styles.icon} strokeWidth={1.75} />
                  </div>
                  <div className={styles.numberRow} dir="ltr">
                    <span
                      ref={(el) => {
                        numberRefs.current[idx] = el;
                      }}
                      className={styles.numberValue}
                    >
                      {formatMetricValue(0, metric.decimals)}
                    </span>
                    <span className={styles.numberSuffix}>{metric.suffix}</span>
                  </div>
                  <p className={styles.label}>{t(metric.labelKey, metric.labelDefault)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
};
