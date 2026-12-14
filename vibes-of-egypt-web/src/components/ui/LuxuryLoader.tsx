import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import styles from './LuxuryLoader.module.css';

export const LuxuryLoader: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className={styles.loaderShell} role="status" aria-live="polite" aria-label={t('loader_aria', 'Loading page')}>
      <div className={styles.loaderCard}>
        <div className={styles.emblemWrap} aria-hidden="true">
          <svg className={styles.pyramidSvg} viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="14" r="5" fill="#C99A43" opacity="0.9" />
            <path
              d="M32 22L54 52H10L32 22Z"
              stroke="#C99A43"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M32 22V52" stroke="#C99A43" strokeWidth="1.2" opacity="0.55" />
            <path d="M21 37H43" stroke="#C99A43" strokeWidth="1.2" opacity="0.45" />
          </svg>
        </div>

        <span className={styles.brandTitle}>VIBES OF EGYPT</span>
        <p className={styles.tagline}>{t('loader_tagline', 'Curating your Egyptian journey...')}</p>

        <div className={styles.shimmerTrack} aria-hidden="true">
          <div className={styles.shimmerBar} />
        </div>
      </div>
    </div>
  );
};
