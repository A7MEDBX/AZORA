import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { usePageMeta } from '@/hooks/usePageMeta';

export interface DetailNotFoundProps {
  title: string;
  description: string;
  ctaLabel: string;
  ctaTo: string;
}

/**
 * Shared soft-404 guard for missing detail slugs:
 * sets proper <h1>, localized title/description, and robots="noindex, nofollow"
 * with canonical & hreflang removed so invalid slugs are never indexed.
 */
export const DetailNotFound: React.FC<DetailNotFoundProps> = ({
  title,
  description,
  ctaLabel,
  ctaTo,
}) => {
  const { localizePath } = useLanguage();

  usePageMeta({
    title,
    description,
    noindex: true,
  });

  return (
    <div style={{ padding: '8rem 2rem', textAlign: 'center' }}>
      <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', marginBottom: '1rem' }}>
        {title}
      </h1>
      <p style={{ color: 'var(--color-gray-600)', marginBottom: '1.5rem' }}>{description}</p>
      <Link
        to={localizePath(ctaTo)}
        style={{
          display: 'inline-block',
          background: 'var(--color-egyptian-gold)',
          color: 'var(--color-midnight-black)',
          fontWeight: 700,
          padding: '0.75rem 1.75rem',
          borderRadius: '9999px',
        }}
      >
        {ctaLabel}
      </Link>
    </div>
  );
};
