import React, { useEffect, useRef, useState } from 'react';
import { Compass, MapPin, Star, Users } from 'lucide-react';
import { Container } from '@/components/ui';
import { useLanguage } from '@/context/LanguageContext';
import styles from './StatsCounterSection.module.css';

interface StatMetric {
  id: string;
  target: number;
  decimals: number;
  suffix: string;
  labelKey: string;
  labelDefault: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number; 'aria-hidden'?: boolean }>;
}

const STATS_METRICS: StatMetric[] = [
  {
    id: 'tours',
    target: 4000,
    decimals: 0,
    suffix: '+',
    labelKey: 'stats_tours_label',
    labelDefault: 'Successful Tours Completed',
    Icon: Compass,
  },
  {
    id: 'travelers',
    target: 15000,
    decimals: 0,
    suffix: '+',
    labelKey: 'stats_travelers_label',
    labelDefault: 'Happy Global Travelers',
    Icon: Users,
  },
  {
    id: 'destinations',
    target: 21,
    decimals: 0,
    suffix: '+',
    labelKey: 'stats_destinations_label',
    labelDefault: 'Iconic Egyptian Destinations',
    Icon: MapPin,
  },
  {
    id: 'rating',
    target: 4.9,
    decimals: 1,
    suffix: '/5',
    labelKey: 'stats_rating_label',
    labelDefault: 'Verified Guest Rating',
    Icon: Star,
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
  const [hasStarted, setHasStarted] = useState(false);
  const [values, setValues] = useState<number[]>(() => STATS_METRICS.map(() => 0));

  useEffect(() => {
    if (typeof window === 'undefined') {
      setValues(STATS_METRICS.map((m) => m.target));
      setHasStarted(true);
      return;
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValues(STATS_METRICS.map((m) => m.target));
      setHasStarted(true);
      return;
    }

    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setValues(STATS_METRICS.map((m) => m.target));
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
      setValues(STATS_METRICS.map((m) => m.target));
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawProgress = Math.min(1, elapsed / ANIMATION_DURATION_MS);
      const eased = easeOutCubic(rawProgress);

      setValues(STATS_METRICS.map((metric) => metric.target * eased));

      if (rawProgress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setValues(STATS_METRICS.map((metric) => metric.target));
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
              const displayValue = formatMetricValue(values[idx] ?? 0, metric.decimals);
              return (
                <div key={metric.id} className={styles.statItem}>
                  <div className={styles.iconWrap} aria-hidden="true">
                    <IconComponent className={styles.icon} strokeWidth={1.75} aria-hidden />
                  </div>
                  <div className={styles.numberRow} dir="ltr">
                    <span className={styles.numberValue}>{displayValue}</span>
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
