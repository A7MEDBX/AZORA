import React from 'react';
import { PageHero } from '@/components/common/PageHero';

export interface PageBannerProps {
  overline?: string;
  title: string;
  subtitle?: string;
  backgroundImage?: string;
  imageAlt?: string;
  imagePosition?: string;
  align?: 'center' | 'start';
  breadcrumbs?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export const PageBanner: React.FC<PageBannerProps> = ({
  overline,
  title,
  subtitle,
  backgroundImage,
  imageAlt,
  imagePosition = 'center 42%',
  align = 'center',
  breadcrumbs,
  children,
  className = '',
}) => {
  return (
    <PageHero
      overline={overline}
      title={title}
      subtitle={subtitle}
      imageUrl={backgroundImage}
      imageAlt={imageAlt}
      objectPosition={imagePosition}
      variant="default"
      align={align}
      breadcrumbs={breadcrumbs}
      className={className}
    >
      {children}
    </PageHero>
  );
};
