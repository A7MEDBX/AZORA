import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import { Modal } from './Modal';
import styles from './UIExtras.module.css';

export type GalleryImageItem = string | { src: string; alt?: string; caption?: string };

export interface ImageGalleryProps {
  images: GalleryImageItem[];
  className?: string;
  alt?: string;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({ images, className = '', alt: defaultAlt }) => {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const normalizedImages = (images || [])
    .map((img) =>
      typeof img === 'string'
        ? { src: img.trim(), alt: defaultAlt || 'Gallery photo' }
        : { ...img, src: img.src.trim() }
    )
    .filter((img) => Boolean(img.src));

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % normalizedImages.length));
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + normalizedImages.length) % normalizedImages.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, normalizedImages.length]);

  if (normalizedImages.length === 0) return null;

  const activeImg = activeIndex !== null ? normalizedImages[activeIndex] : null;

  return (
    <>
      <div className={`${styles.galleryGrid} ${className}`}>
        {normalizedImages.map((img, idx) => (
          <div
            key={`${img.src}-${idx}`}
            className={styles.galleryItem}
            onClick={() => setActiveIndex(idx)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveIndex(idx);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`View image ${idx + 1} of ${normalizedImages.length}: ${img.alt || 'Gallery photo'}`}
          >
            <img
              {...buildResponsiveImageProps(img.src, 'gallery')}
              width={640}
              height={480}
              alt={img.alt || defaultAlt || 'Egypt antiquity photo'}
              className={styles.galleryImage}
              loading="lazy"
              decoding="async"
            />
          </div>
        ))}
      </div>

      <Modal isOpen={activeImg !== null} onClose={() => setActiveIndex(null)}>
        {activeImg && activeIndex !== null && (
          <div style={{ textAlign: 'center', position: 'relative' }}>
            <img
              {...buildResponsiveImageProps(activeImg.src, 'lightbox')}
              alt={activeImg.alt || 'Expanded preview'}
              decoding="async"
              style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: '0.5rem' }}
            />
            {normalizedImages.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: '1rem',
                  gap: '1rem',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((activeIndex - 1 + normalizedImages.length) % normalizedImages.length)
                  }
                  style={{
                    padding: '0.45rem 1rem',
                    borderRadius: '9999px',
                    border: '1px solid var(--color-gray-300)',
                    background: 'var(--color-bg-secondary)',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  {t('gallery_prev', '← Prev')}
                </button>
                <span style={{ fontSize: '0.85rem', color: 'var(--color-gray-600)', fontWeight: 600 }}>
                  {activeIndex + 1} / {normalizedImages.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex((activeIndex + 1) % normalizedImages.length)}
                  style={{
                    padding: '0.45rem 1rem',
                    borderRadius: '9999px',
                    border: '1px solid var(--color-gray-300)',
                    background: 'var(--color-bg-secondary)',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  {t('gallery_next', 'Next →')}
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
};
