import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import styles from './FloatingActions.module.css';

const WHATSAPP_URL =
  'https://wa.me/201010329152?text=Hello%20Vibes%20of%20Egypt%20Concierge%2C%20I%20would%20like%20to%20plan%20a%20private%20journey.';

const CIRCLE_RADIUS = 21;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export const FloatingActions: React.FC = () => {
  const { t } = useLanguage();
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setShowBackToTop(y > 350);
      setScrollProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        updateScroll();
        rafId = 0;
      });
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const strokeOffset = CIRCLE_CIRCUMFERENCE * (1 - scrollProgress);

  return (
    <>
      {/* Luxury Scroll-to-Top Floating Button (stacked directly above WhatsApp) */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label={t('back_to_top', 'Back to top')}
        title={t('back_to_top', 'Back to top')}
        className={`${styles.backToTopBtn} ${showBackToTop ? styles.backToTopVisible : ''}`}
      >
        <svg className={styles.progressRing} viewBox="0 0 48 48" aria-hidden="true">
          <circle
            className={styles.progressTrack}
            cx="24"
            cy="24"
            r={CIRCLE_RADIUS}
            strokeWidth="2"
            fill="none"
          />
          <circle
            className={styles.progressFill}
            cx="24"
            cy="24"
            r={CIRCLE_RADIUS}
            strokeWidth="2.2"
            fill="none"
            strokeDasharray={CIRCLE_CIRCUMFERENCE}
            strokeDashoffset={strokeOffset}
          />
        </svg>
        <svg
          className={styles.arrowIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>

      {/* Persistent Floating WhatsApp Concierge Button */}
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('whatsapp_aria', 'Chat with Concierge on WhatsApp')}
        className={styles.whatsappBtn}
      >
        <span className={styles.whatsappPulse} aria-hidden="true" />
        <span className={styles.whatsappTooltip}>{t('whatsapp_tooltip', 'Chat with Concierge')}</span>
        <svg
          className={styles.whatsappIcon}
          viewBox="0 0 32 32"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.353.615 4.65 1.783 6.674L2.667 29.333l6.842-1.755A13.28 13.28 0 0 0 16.004 29.333c7.363 0 13.33-5.972 13.33-13.333S23.367 2.667 16.004 2.667zm0 24.442c-2.094 0-4.142-.562-5.925-1.624l-.425-.252-4.06 1.041 1.084-3.958-.277-.44a11.082 11.082 0 0 1-1.703-5.876c0-6.125 4.983-11.108 11.11-11.108 6.125 0 11.104 4.983 11.104 11.108 0 6.126-4.979 11.109-11.108 11.109zm6.094-8.322c-.334-.167-1.976-.975-2.282-1.086-.306-.112-.529-.167-.751.167-.223.334-.862 1.086-1.057 1.309-.195.222-.39.25-.724.083-.334-.167-1.41-.52-2.686-1.658-.993-.886-1.664-1.98-1.859-2.314-.195-.334-.021-.514.147-.68.15-.15.334-.39.501-.584.167-.195.223-.334.334-.557.111-.222.056-.417-.028-.584-.083-.167-.751-1.81-1.03-2.478-.271-.651-.547-.563-.751-.573l-.64-.011c-.223 0-.584.083-.89.417-.306.334-1.169 1.142-1.169 2.784s1.197 3.23 1.364 3.452c.167.223 2.355 3.596 5.706 5.043.797.344 1.42.55 1.905.704.8.254 1.529.218 2.104.132.642-.096 1.976-.808 2.254-1.588.278-.779.278-1.447.195-1.588-.084-.14-.306-.223-.64-.39z" />
        </svg>
      </a>
    </>
  );
};
