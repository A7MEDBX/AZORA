import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './PageHero.module.css';

export interface PageHeroProps {
  overline?: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string | null;
  imageAlt?: string;
  objectPosition?: string;
  variant?: 'default' | 'detail';
  align?: 'center' | 'start';
  isLoading?: boolean;
  breadcrumbs?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export const PageHero: React.FC<PageHeroProps> = ({
  overline,
  title,
  subtitle,
  imageUrl,
  imageAlt,
  objectPosition = 'center 42%',
  variant = 'default',
  align = 'center',
  isLoading = false,
  breadcrumbs,
  children,
  className = '',
}) => {
  const { pathname } = useLocation();
  const responsiveHero = isLoading ? { src: '' } : buildResponsiveImageProps(imageUrl, 'hero');
  const resolvedUrl = responsiveHero.src;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  const isLoaded = Boolean(resolvedUrl) && loadedUrl === resolvedUrl;

  useEffect(() => {
    if (!resolvedUrl) return;
    const node = imgRef.current;
    if (node && node.complete && node.naturalWidth > 0) {
      setLoadedUrl(resolvedUrl);
    }
  }, [resolvedUrl]);

  const heroClasses = [
    styles.hero,
    variant === 'detail' ? styles.heroDetail : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const contentClasses = [
    styles.contentWrap,
    align === 'start' ? styles.alignStart : styles.alignCenter,
  ].join(' ');

  const mediaKey = resolvedUrl || pathname;

  return (
    <section
      className={heroClasses}
      data-page-hero={variant}
      data-hero-loaded={isLoaded ? 'true' : 'false'}
    >
      {/* Immediate deep-obsidian editorial backdrop with subtle shimmer until cover is loaded */}
      <div
        className={`${styles.backdrop} ${!isLoaded ? styles.backdropLoading : styles.backdropHidden}`}
        aria-hidden="true"
      />

      {/* Strict React key unmount ensures zero stale image carryover across routes */}
      {resolvedUrl && (
        <div
          key={mediaKey}
          className={styles.mediaLayer}
          aria-hidden={!imageAlt && !title ? 'true' : undefined}
        >
          <img
            ref={imgRef}
            src={responsiveHero.src}
            srcSet={responsiveHero.srcSet}
            sizes={responsiveHero.sizes}
            width={1440}
            height={810}
            alt={imageAlt || title || ''}
            className={`${styles.heroImg} ${isLoaded ? styles.heroImgLoaded : ''}`}
            style={{ objectPosition }}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onLoad={() => setLoadedUrl(resolvedUrl)}
            onError={() => setLoadedUrl(null)}
          />
        </div>
      )}

      {/* Vibrant upper/middle 65% framing with readable lower 35% gradient scrim */}
      <div className={styles.scrim} aria-hidden="true" />

      <Container size="standard" className={contentClasses}>
        {isLoading ? (
          <div className={styles.skeletonStack} aria-busy="true" aria-label="Loading page cover">
            <div className={`${styles.skeletonBar} ${styles.skeletonBadge}`} />
            <div className={`${styles.skeletonBar} ${styles.skeletonTitle}`} />
            <div className={`${styles.skeletonBar} ${styles.skeletonSubtitle}`} />
          </div>
        ) : (
          <>
            {breadcrumbs && <div className={styles.breadcrumbsSlot}>{breadcrumbs}</div>}
            {overline && <span className={styles.overline}>{overline}</span>}
            {title && <h1 className={styles.title}>{title}</h1>}
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
            {children && <div className={styles.childrenSlot}>{children}</div>}
          </>
        )}
      </Container>
    </section>
  );
};
