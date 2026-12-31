import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Container, Breadcrumbs } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { useLanguage } from '@/context/LanguageContext';
import { buildArticleGraph } from '@/utils/structuredData';
import { formatLocalizedDate, getLocalizedList, getLocalizedValue } from '@/utils/localize';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import type { ArticleDetailTemplateProps } from './types';
import styles from './ArticleDetailTemplate.module.css';

export const ArticleDetailTemplate: React.FC<ArticleDetailTemplateProps> = ({
  article,
  relatedArticles = []
}) => {
  const { language, t, localizePath } = useLanguage();
  const displayTitle = getLocalizedValue(article, 'title', language);
  const displayExcerpt = getLocalizedValue(article, 'excerpt', language);
  const displayContent = getLocalizedList(article, 'content', language);
  const displayCategory = getLocalizedValue(article, 'category', language);
  const displayReadTime = getLocalizedValue(article, 'readTime', language);
  const displayAuthorRole =
    getLocalizedValue(article, 'authorRole', language) ||
    t('detail_editorial_board', 'Egyptology Editorial Board');
  const displayDate = formatLocalizedDate(article.publishedAt || article.date, language);

  usePageMeta({
    title:
      displayTitle.length > 52
        ? displayTitle
        : `${displayTitle} — ${t('nav_journal', 'Travel Journal')}`,
    description: displayExcerpt,
    image: article.image,
    type: 'article',
  });

  const articleSchema = useMemo(
    () =>
      buildArticleGraph({
        article,
        title: displayTitle,
        description: displayExcerpt,
        lang: language,
        homeLabel: t('nav_home', 'Home'),
        journalLabel: t('nav_journal', 'Travel Journal'),
      }),
    [article, displayTitle, displayExcerpt, language, t]
  );
  useJsonLd('detail-schema', articleSchema);

  return (
    <div className={styles.pageWrap}>
      {/* Hero Header */}
      <PageHero
        variant="detail"
        align="start"
        imageUrl={article.image}
        imageAlt={displayTitle}
        overline={displayCategory}
        title={displayTitle}
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: t('nav_journal', 'Travel Journal'), href: '/journal' },
              { label: displayCategory, href: '/journal' },
              { label: displayTitle }
            ]}
          />
        }
      >
        <div className={styles.metaRow}>
          <span>
            {t('detail_by_author', 'By')} {article.author}
          </span>
          <span>•</span>
          <span>{displayDate}</span>
          <span>•</span>
          <span>⏱️ {displayReadTime}</span>
        </div>
      </PageHero>

      {/* Main Content Layout */}
      <section className={styles.contentSection}>
        <Container size="standard">
          <div className={styles.layout}>
            {/* Left Column: Article Body */}
            <article className={styles.mainCol}>
              <div className={styles.articleCard}>
                <p className={styles.excerpt}>{displayExcerpt}</p>

                {displayContent.map((paragraph, idx) => (
                  <p key={idx} className={styles.bodyParagraph}>
                    {paragraph}
                  </p>
                ))}

                <div className={styles.authorBox}>
                  {article.authorAvatar && (
                    <img
                      {...buildResponsiveImageProps(article.authorAvatar, 'thumbnail')}
                      alt={article.author}
                      className={styles.authorAvatar}
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <div>
                    <div className={styles.authorName}>{article.author}</div>
                    <div className={styles.authorRole}>{displayAuthorRole}</div>
                  </div>
                </div>
              </div>
            </article>

            {/* Right Column: Related Articles & Planning CTA */}
            <aside className={styles.sidebarCol}>
              <div className={styles.sidebarCard}>
                <h2 className={styles.sidebarHeading}>
                  {t('detail_related_dispatches', 'Related Dispatches')}
                </h2>

                {relatedArticles.length > 0 && (
                  <div className={styles.relatedList}>
                    {relatedArticles.map(rel => {
                      const relTitle = getLocalizedValue(rel, 'title', language);
                      const relDate = formatLocalizedDate(rel.publishedAt || rel.date, language);
                      return (
                        <Link
                          key={rel.id}
                          to={localizePath(`/journal/${rel.slug || rel.id}`)}
                          className={styles.relatedItem}
                        >
                          <img
                            {...buildResponsiveImageProps(rel.image, 'card')}
                            alt={relTitle}
                            className={styles.relatedImg}
                            loading="lazy"
                            decoding="async"
                          />
                          <div>
                            <h3 className={styles.relatedTitle}>{relTitle}</h3>
                            <span className={styles.relatedDate}>{relDate}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                <Link to={localizePath('/plan-your-trip')} className={styles.planBtn}>
                  {t('detail_craft_custom_itinerary', 'Craft Your Custom Itinerary')}
                </Link>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </div>
  );
};
