import React from 'react';
import { Link } from 'react-router-dom';
import type { TranslationsMap } from '@/types';
import { useLanguage } from '@/context/LanguageContext';
import { formatLocalizedDate, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import styles from './Cards.module.css';

export interface ArticleItem {
  id: string;
  title: string;
  excerpt: string;
  image: string;
  category: string;
  readTime: string;
  date: string;
  publishedAt?: string;
  slug?: string;
  translations?: TranslationsMap;
}

export interface ArticleCardProps {
  article: ArticleItem;
  className?: string;
}

export const ArticleCard: React.FC<ArticleCardProps> = ({ article, className = '' }) => {
  const { language, t, localizePath } = useLanguage();
  const displayTitle = getLocalizedValue(article, 'title', language);
  const displayExcerpt = getLocalizedValue(article, 'excerpt', language);
  const displayCategory = getLocalizedValue(article, 'category', language);
  const displayReadTime = getLocalizedValue(article, 'readTime', language);
  const displayDate = formatLocalizedDate(article.publishedAt || article.date, language);
  const imgProps = buildResponsiveImageProps(article.image, 'card');

  return (
    <article className={`${styles.articleCard} ${className}`}>
      <div className={styles.articleImgWrap}>
        <img
          {...imgProps}
          width={640}
          height={400}
          alt={displayTitle}
          className={styles.articleImg}
          loading="lazy"
          decoding="async"
        />
        <span className={styles.badge}>{displayCategory}</span>
      </div>

      <div className={styles.articleBody}>
        <div className={styles.articleMeta}>
          <span>{displayDate}</span>
          <span>•</span>
          <span>{displayReadTime}</span>
        </div>

        <h3 className={styles.articleTitle}>{displayTitle}</h3>
        <p className={styles.articleExcerpt}>{displayExcerpt}</p>

        <Link
          to={localizePath(`/journal/${article.slug || article.id}`)}
          className={styles.readMoreLink}
        >
          {t('card_read_article', 'Read Article →')}
        </Link>
      </div>
    </article>
  );
};
