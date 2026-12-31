import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import styles from './FloatingActions.module.css';

const WHATSAPP_URL =
  'https://wa.me/201010004831?text=Hello%20Vibes%20of%20Egypt%20Concierge%2C%20I%20would%20like%20to%20plan%20a%20private%20journey.';

const CIRCLE_RADIUS = 21;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export const FloatingActions: React.FC = () => {
  const { t } = useLanguage();
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const progressCircleRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const updateScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const nextVisible = y > 350;
      setShowBackToTop((prev) => (prev === nextVisible ? prev : nextVisible));

      // Update SVG stroke offset directly via ref to avoid 60fps React re-renders during scroll
      if (progressCircleRef.current) {
        const progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
        const offset = CIRCLE_CIRCUMFERENCE * (1 - progress);
        progressCircleRef.current.style.strokeDashoffset = String(offset);
      }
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

  useEffect(() => {
    if (promptDismissed) return;
    // Keep mobile viewports unobstructed; only auto-reveal the prompt bubble on desktop/tablet widths
    if (typeof window !== 'undefined' && window.innerWidth <= 640) return;
    const timer = window.setTimeout(() => {
      setShowPrompt(true);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [promptDismissed]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDismissPrompt = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setShowPrompt(false);
    setPromptDismissed(true);
  };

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
            ref={progressCircleRef}
            className={styles.progressFill}
            cx="24"
            cy="24"
            r={CIRCLE_RADIUS}
            strokeWidth="2.2"
            fill="none"
            strokeDasharray={CIRCLE_CIRCUMFERENCE}
            strokeDashoffset={CIRCLE_CIRCUMFERENCE}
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

      {/* Persistent Floating WhatsApp Concierge Dock */}
      <div className={styles.whatsappDock}>
        {showPrompt && !promptDismissed && (
          <div className={styles.whatsappBubble} role="status" aria-live="polite">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.whatsappBubbleLink}
            >
              <span className={styles.bubbleAvatarWrap} aria-hidden="true">
                <picture>
                  <source type="image/webp" srcSet="/images/brand/vibes-of-egypt-logo-120.webp" />
                  <img
                    src="/images/brand/vibes-of-egypt-logo.png"
                    alt=""
                    width={30}
                    height={20}
                    className={styles.bubbleAvatarImg}
                    loading="lazy"
                    decoding="async"
                  />
                </picture>
                <span className={styles.bubbleOnlineDot} />
              </span>
              <span className={styles.bubbleCopy}>
                <span className={styles.bubbleTitle}>
                  {t('whatsapp_prompt_title', 'Plan your Egypt trip with us')}
                </span>
                <span className={styles.bubbleSub}>
                  {t('whatsapp_prompt_sub', 'Chat live with our Cairo concierge')}
                </span>
              </span>
            </a>
            <button
              type="button"
              className={styles.bubbleClose}
              onClick={handleDismissPrompt}
              aria-label={t('close', 'Close')}
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}

        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('whatsapp_aria', 'Chat with Concierge on WhatsApp')}
          className={styles.whatsappBtn}
        >
          <span className={styles.whatsappPulse} aria-hidden="true" />
          <span className={styles.whatsappPulseDelayed} aria-hidden="true" />
          <span className={styles.whatsappOnlineBadge} aria-hidden="true" />
          <svg
            className={styles.whatsappIcon}
            viewBox="0 0 448 512"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-.5-.3-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
          </svg>
        </a>
      </div>
    </>
  );
};
