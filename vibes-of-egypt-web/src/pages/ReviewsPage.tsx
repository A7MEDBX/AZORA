import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiClientError } from '@/api/client';
import { PageHero } from '@/components/common/PageHero';
import { Container } from '@/components/ui';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { useLanguage } from '@/context/LanguageContext';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildReviewsPageGraph } from '@/utils/structuredData';
import {
  computeLocalReviewsSummary,
  fetchReviewsWithSummary,
  submitPublicReview,
} from '@/services/catalogService';
import type { Review, ReviewsSummary } from '@/types';
import { buildResponsiveImageProps } from '@/utils/imageOptimize';
import { formatLocalizedDate } from '@/utils/localize';
import styles from './ReviewsPage.module.css';

type RatingFilter = 'all' | '5' | '4' | '3_below';
type SortOrder = 'recent' | 'highest';

interface FormState {
  name: string;
  email: string;
  rating: number;
  title: string;
  country: string;
  tripName: string;
  comment: string;
  website: string;
}

const INITIAL_FORM: FormState = {
  name: '',
  email: '',
  rating: 5,
  title: '',
  country: '',
  tripName: '',
  comment: '',
  website: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const StarIcon: React.FC<{ filled: boolean; className?: string }> = ({ filled, className }) => (
  <svg
    className={className ?? (filled ? styles.starFilled : styles.starEmpty)}
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.955a1 1 0 00.95.69h4.158c.969 0 1.371 1.24.588 1.81l-3.364 2.444a1 1 0 00-.364 1.118l1.287 3.955c.3.921-.755 1.688-1.54 1.118l-3.364-2.444a1 1 0 00-1.176 0l-3.364 2.444c-.784.57-1.838-.197-1.539-1.118l1.286-3.955a1 1 0 00-.364-1.118L2.067 9.382c-.783-.57-.38-1.81.588-1.81h4.158a1 1 0 00.95-.69l1.286-3.955z" />
  </svg>
);

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ReviewsPage() {
  const { language, t } = useLanguage();

  usePageMeta({
    title: t('reviews_page_hero_title', 'Traveler Stories & Reviews'),
    description: t(
      'reviews_page_hero_subtitle',
      'Read candid impressions from guests who have journeyed across Egypt with us—and share your own story.'
    ),
  });

  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewsSummary>({
    averageRating: 0,
    totalCount: 0,
    ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });

  const reviewsSchema = useMemo(
    () =>
      buildReviewsPageGraph({
        summary,
        lang: language,
        homeLabel: t('nav_home', 'Home'),
        reviewsLabel: t('reviews_page_hero_title', 'Traveler Stories & Reviews'),
      }),
    [summary, language, t]
  );
  useJsonLd('page-schema', reviewsSchema);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('recent');
  const [newlySubmittedId, setNewlySubmittedId] = useState<string | null>(null);

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formCardRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await fetchReviewsWithSummary({ lang: language, sort: 'recent' });
      setReviews(result.reviews);
      setSummary(result.summary);
    } catch {
      setLoadError(
        t('reviews_page_load_error', 'We could not load guest reviews right now. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  }, [language, t]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const ratingLabels: Record<number, string> = useMemo(
    () => ({
      1: t('reviews_page_rating_1', 'Poor'),
      2: t('reviews_page_rating_2', 'Fair'),
      3: t('reviews_page_rating_3', 'Good'),
      4: t('reviews_page_rating_4', 'Great'),
      5: t('reviews_page_rating_5', 'Unforgettable'),
    }),
    [t]
  );

  const filteredAndSortedReviews = useMemo(() => {
    const filtered = reviews.filter((rev) => {
      const rounded = Math.round(rev.rating || 5);
      if (ratingFilter === '5') return rounded === 5;
      if (ratingFilter === '4') return rounded === 4;
      if (ratingFilter === '3_below') return rounded <= 3;
      return true;
    });

    if (sortOrder === 'highest') {
      return [...filtered].sort((a, b) => {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
    }

    return filtered;
  }, [reviews, ratingFilter, sortOrder]);

  const scrollToForm = () => {
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 350);
  };

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const handleStarKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, starValue: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      updateField('rating', Math.min(5, starValue + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      updateField('rating', Math.max(1, starValue - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      updateField('rating', 1);
    } else if (e.key === 'End') {
      e.preventDefault();
      updateField('rating', 5);
    }
  };

  const validateForm = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedComment = form.comment.trim();

    if (trimmedName.length < 2) {
      errors.name = t('reviews_page_err_name', 'Please enter your name (at least 2 characters).');
    } else if (trimmedName.length > 80) {
      errors.name = t('reviews_page_err_name_max', 'Name must be 80 characters or fewer.');
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = t('reviews_page_err_email', 'Please enter a valid email address.');
    }

    if (form.rating < 1 || form.rating > 5) {
      errors.rating = t('reviews_page_err_rating', 'Please select a star rating from 1 to 5.');
    }

    if (trimmedComment.length < 10) {
      errors.comment = t(
        'reviews_page_err_comment_min',
        'Please share at least 10 characters about your experience.'
      );
    } else if (trimmedComment.length > 1200) {
      errors.comment = t(
        'reviews_page_err_comment_max',
        'Review message must be 1,200 characters or fewer.'
      );
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    const clientErrors = validateForm();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const result = await submitPublicReview({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        rating: form.rating,
        title: form.title.trim() || undefined,
        country: form.country.trim() || undefined,
        tripName: form.tripName.trim() || undefined,
        comment: form.comment.trim(),
        website: form.website || undefined,
      });

      if (result.approved && result.review) {
        setReviews((prev) => {
          const deduped = prev.filter((item) => item.id !== result.review.id);
          const next = [result.review, ...deduped];
          setSummary(computeLocalReviewsSummary(next));
          return next;
        });
        setNewlySubmittedId(result.review.id);
        setRatingFilter('all');
        setSortOrder('recent');
        setSubmitSuccess(
          t(
            'reviews_page_submit_success',
            'Thank you for sharing your story! Your review is now live below.'
          )
        );
      } else {
        setSubmitSuccess(
          t(
            'reviews_page_submit_pending',
            'Thank you! Your review has been received and will appear once reviewed.'
          )
        );
      }

      setForm(INITIAL_FORM);
      setHoverRating(0);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.isRateLimited) {
          setSubmitError(
            err.message ||
              t(
                'reviews_page_err_rate_limit',
                'You have submitted too many reviews recently. Please wait a moment before trying again.'
              )
          );
        } else {
          if (Object.keys(err.fieldErrors).length > 0) {
            setFieldErrors(err.fieldErrors);
          }
          setSubmitError(
            err.message ||
              t('reviews_page_err_generic', 'Unable to submit your review. Please check your details.')
          );
        }
      } else {
        setSubmitError(
          t('reviews_page_err_generic', 'Unable to submit your review. Please try again shortly.')
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeStarPreview = hoverRating || form.rating;
  const displayAvg = summary.totalCount > 0 ? summary.averageRating.toFixed(1) : '5.0';

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline={t('reviews_page_hero_overline', 'Guest Stories')}
        title={t('reviews_page_hero_title', 'Traveler Stories & Reviews')}
        subtitle={t(
          'reviews_page_hero_subtitle',
          'Candid reflections from travelers who explored Cairo, the Nile, and the Red Sea with Vibes of Egypt.'
        )}
        imageUrl={PAGE_COVERS.reviews.url}
        imageAlt={PAGE_COVERS.reviews.alt}
        objectPosition={PAGE_COVERS.reviews.objectPosition}
      />

      <section className={styles.mainSection}>
        <Container size="standard">
          {/* Top Overview Strip: Aggregate Score + Distribution Bars + Write CTA */}
          <div className={styles.overviewStrip}>
            <div className={styles.scoreBlock}>
              <div className={styles.scoreRow}>
                <span className={styles.scoreNumber}>{displayAvg}</span>
                <span className={styles.scoreOutOf}>/ 5.0</span>
              </div>
              <div
                className={styles.overviewStars}
                aria-label={`${displayAvg} out of 5 average rating`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon
                    key={star}
                    filled={star <= Math.round(summary.averageRating || 5)}
                    className={
                      star <= Math.round(summary.averageRating || 5)
                        ? styles.overviewStarFilled
                        : styles.overviewStarEmpty
                    }
                  />
                ))}
              </div>
              <p className={styles.scoreCaption}>
                {summary.totalCount}{' '}
                {summary.totalCount === 1
                  ? t('reviews_verified_single', 'Verified Review')
                  : t('reviews_verified_plural', 'Verified Reviews')}
              </p>
            </div>

            <div className={styles.distributionBlock} aria-label="Rating breakdown">
              {([5, 4, 3, 2, 1] as const).map((starLevel) => {
                const count = summary.ratingBreakdown[starLevel] ?? 0;
                const pct =
                  summary.totalCount > 0 ? Math.round((count / summary.totalCount) * 100) : 0;
                return (
                  <div key={starLevel} className={styles.distRow}>
                    <span className={styles.distLabel}>{starLevel} ★</span>
                    <div className={styles.distTrack} aria-hidden="true">
                      <div className={styles.distFill} style={{ width: `${pct}%` }} />
                    </div>
                    <span className={styles.distCount}>{count}</span>
                  </div>
                );
              })}
            </div>

            <div className={styles.overviewAction}>
              <p className={styles.overviewPrompt}>
                {t(
                  'reviews_page_overview_prompt',
                  'Recently returned from Egypt? We would love to hear your impressions.'
                )}
              </p>
              <button type="button" className={styles.writeCtaBtn} onClick={scrollToForm}>
                {t('reviews_page_write_cta', 'Write a Review')}
              </button>
            </div>
          </div>

          {/* Two-Column Editorial Grid: Feed (Left) + Sticky Form (Right) */}
          <div className={styles.contentGrid}>
            {/* Left Column: Filter Toolbar + Reviews Feed */}
            <div className={styles.feedCol}>
              <h2 className="sr-only">{t('reviews_page_hero_title', 'Traveler Stories & Reviews')}</h2>
              <div className={styles.toolbar}>
                <div
                  className={styles.filterPills}
                  role="group"
                  aria-label={t('reviews_page_filter_label', 'Filter reviews by rating')}
                >
                  {(
                    [
                      { id: 'all', label: t('reviews_page_filter_all', 'All') },
                      { id: '5', label: '5 ★' },
                      { id: '4', label: '4 ★' },
                      { id: '3_below', label: t('reviews_page_filter_3_below', '3 ★ & below') },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      className={`${styles.filterPill} ${ratingFilter === pill.id ? styles.filterPillActive : ''}`}
                      onClick={() => setRatingFilter(pill.id)}
                      aria-pressed={ratingFilter === pill.id}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <label className={styles.sortWrap}>
                  <span className={styles.sortLabel}>{t('reviews_page_sort_label', 'Sort by')}</span>
                  <select
                    className={styles.sortSelect}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                    aria-label={t('reviews_page_sort_label', 'Sort by')}
                  >
                    <option value="recent">{t('reviews_page_sort_recent', 'Most Recent')}</option>
                    <option value="highest">{t('reviews_page_sort_highest', 'Highest Rated')}</option>
                  </select>
                </label>
              </div>

              {loading ? (
                <div className={styles.skeletonList} aria-busy="true" aria-label="Loading reviews">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className={styles.skeletonCard}>
                      <div className={styles.skeletonLineShort} />
                      <div className={styles.skeletonLineLong} />
                      <div className={styles.skeletonLineMed} />
                    </div>
                  ))}
                </div>
              ) : loadError ? (
                <div className={styles.emptyState} role="alert">
                  <p className={styles.emptyText}>{loadError}</p>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => void loadReviews()}
                  >
                    {t('reviews_page_retry', 'Try Again')}
                  </button>
                </div>
              ) : filteredAndSortedReviews.length === 0 ? (
                <div className={styles.emptyState}>
                  <h3 className={styles.emptyTitle}>
                    {t('reviews_page_empty_title', 'No reviews match this filter yet')}
                  </h3>
                  <p className={styles.emptyText}>
                    {t(
                      'reviews_page_empty_subtitle',
                      'Try viewing all ratings or be the first to share your journey.'
                    )}
                  </p>
                  {ratingFilter !== 'all' && (
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => setRatingFilter('all')}
                    >
                      {t('reviews_page_show_all', 'Show All Reviews')}
                    </button>
                  )}
                </div>
              ) : (
                <div className={styles.reviewsList}>
                  {filteredAndSortedReviews.map((rev) => {
                    const stars = Math.max(1, Math.min(5, Math.round(rev.rating || 5)));
                    const isNew = rev.id === newlySubmittedId;
                    return (
                      <article
                        key={rev.id}
                        className={`${styles.reviewCard} ${isNew ? styles.reviewCardHighlight : ''}`}
                      >
                        <div className={styles.cardHeader}>
                          <div className={styles.authorBlock}>
                            {rev.avatar ? (
                              <img
                                {...buildResponsiveImageProps(rev.avatar, 'thumbnail')}
                                alt={`${rev.author} — Vibes of Egypt traveler`}
                                className={styles.avatarImg}
                                loading="lazy"
                                decoding="async"
                              />
                            ) : (
                              <div className={styles.avatarInitials} aria-hidden="true">
                                {getInitials(rev.author)}
                              </div>
                            )}
                            <div className={styles.authorInfo}>
                              <h3 className={styles.authorName}>{rev.author}</h3>
                              <p className={styles.authorMeta}>
                                {[rev.location, formatLocalizedDate(rev.date, language)]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            </div>
                          </div>

                          <div className={styles.cardRatingCol}>
                            <div className={styles.cardStars} aria-label={`${stars} out of 5 stars`}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <StarIcon key={n} filled={n <= stars} />
                              ))}
                            </div>
                            {isNew && (
                              <span className={styles.justPostedBadge}>
                                {t('reviews_page_just_posted', 'Just posted')}
                              </span>
                            )}
                          </div>
                        </div>

                        {rev.title && <h4 className={styles.reviewHeadline}>{rev.title}</h4>}

                        <p className={styles.reviewBody}>{rev.text}</p>

                        {rev.tourOrCruiseName && (
                          <div className={styles.tripPillRow}>
                            <span className={styles.tripPill}>{rev.tourOrCruiseName}</span>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Sticky Review Submission Card */}
            <aside className={styles.formCol}>
              <div ref={formCardRef} className={styles.formCard} id="write-review">
                <div className={styles.formHeader}>
                  <span className={styles.formOverline}>
                    {t('reviews_page_form_overline', 'Your Impressions')}
                  </span>
                  <h2 className={styles.formTitle}>
                    {t('reviews_page_form_title', 'Share Your Experience')}
                  </h2>
                  <p className={styles.formSubtitle}>
                    {t(
                      'reviews_page_form_subtitle',
                      'Your honest perspective helps future travelers plan their Egyptian journey.'
                    )}
                  </p>
                </div>

                {submitSuccess && (
                  <div className={styles.successBanner} role="status" aria-live="polite">
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span>{submitSuccess}</span>
                  </div>
                )}

                {submitError && (
                  <div className={styles.errorBanner} role="alert">
                    {submitError}
                  </div>
                )}

                <form className={styles.form} onSubmit={handleSubmit} noValidate>
                  {/* Honeypot field — hidden from humans */}
                  <div className={styles.honeypot} aria-hidden="true">
                    <label htmlFor="review-website">Website</label>
                    <input
                      id="review-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(e) => updateField('website', e.target.value)}
                    />
                  </div>

                  {/* Interactive 1–5 Star Rating Picker */}
                  <div className={styles.fieldGroup}>
                    <span className={styles.fieldLabel} id="review-rating-label">
                      {t('reviews_page_field_rating', 'Overall Rating')}{' '}
                      <span className={styles.requiredMark}>*</span>
                    </span>
                    <div
                      className={styles.starPickerRow}
                      role="radiogroup"
                      aria-labelledby="review-rating-label"
                      onMouseLeave={() => setHoverRating(0)}
                    >
                      {[1, 2, 3, 4, 5].map((star) => {
                        const isFilled = star <= activeStarPreview;
                        return (
                          <button
                            key={star}
                            type="button"
                            role="radio"
                            aria-checked={form.rating === star}
                            aria-label={`${star} ${star === 1 ? 'star' : 'stars'} - ${ratingLabels[star]}`}
                            className={`${styles.starPickerBtn} ${isFilled ? styles.starPickerActive : ''}`}
                            onMouseEnter={() => setHoverRating(star)}
                            onClick={() => updateField('rating', star)}
                            onKeyDown={(e) => handleStarKeyDown(e, star)}
                          >
                            <StarIcon filled={isFilled} className={styles.starPickerSvg} />
                          </button>
                        );
                      })}
                      <span className={styles.ratingLabelText}>
                        {ratingLabels[activeStarPreview]}
                      </span>
                    </div>
                    {fieldErrors.rating && (
                      <span className={styles.fieldError}>{fieldErrors.rating}</span>
                    )}
                  </div>

                  {/* Full Name */}
                  <div className={styles.fieldGroup}>
                    <label htmlFor="review-name" className={styles.fieldLabel}>
                      {t('reviews_page_field_name', 'Full Name')}{' '}
                      <span className={styles.requiredMark}>*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id="review-name"
                      name="name"
                      type="text"
                      required
                      maxLength={80}
                      placeholder={t('reviews_page_placeholder_name', 'e.g. Claire Bennett')}
                      className={`${styles.input} ${fieldErrors.name ? styles.inputError : ''}`}
                      value={form.name}
                      onChange={(e) => updateField('name', e.target.value)}
                    />
                    {fieldErrors.name && (
                      <span className={styles.fieldError}>{fieldErrors.name}</span>
                    )}
                  </div>

                  {/* Email Address (private) */}
                  <div className={styles.fieldGroup}>
                    <label htmlFor="review-email" className={styles.fieldLabel}>
                      {t('reviews_page_field_email', 'Email Address')}{' '}
                      <span className={styles.requiredMark}>*</span>
                    </label>
                    <input
                      id="review-email"
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      placeholder={t('reviews_page_placeholder_email', 'you@example.com')}
                      className={`${styles.input} ${fieldErrors.email ? styles.inputError : ''}`}
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                    />
                    <span className={styles.privacyNote}>
                      {t('reviews_page_email_privacy', 'Your email will never be published.')}
                    </span>
                    {fieldErrors.email && (
                      <span className={styles.fieldError}>{fieldErrors.email}</span>
                    )}
                  </div>

                  {/* Optional Country & Trip Row */}
                  <div className={styles.twoColRow}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="review-country" className={styles.fieldLabel}>
                        {t('reviews_page_field_country', 'Country / City')}
                      </label>
                      <input
                        id="review-country"
                        name="country"
                        type="text"
                        maxLength={60}
                        placeholder={t('reviews_page_placeholder_country', 'e.g. London, UK')}
                        className={styles.input}
                        value={form.country}
                        onChange={(e) => updateField('country', e.target.value)}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="review-trip" className={styles.fieldLabel}>
                        {t('reviews_page_field_trip', 'Trip Experienced')}
                      </label>
                      <input
                        id="review-trip"
                        name="tripName"
                        type="text"
                        maxLength={120}
                        placeholder={t('reviews_page_placeholder_trip', 'e.g. 4-Night Nile Cruise')}
                        className={styles.input}
                        value={form.tripName}
                        onChange={(e) => updateField('tripName', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Optional Review Headline */}
                  <div className={styles.fieldGroup}>
                    <label htmlFor="review-title" className={styles.fieldLabel}>
                      {t('reviews_page_field_headline', 'Review Headline')}
                    </label>
                    <input
                      id="review-title"
                      name="title"
                      type="text"
                      maxLength={100}
                      placeholder={t(
                        'reviews_page_placeholder_headline',
                        'e.g. Seamless private days from Cairo to Aswan'
                      )}
                      className={styles.input}
                      value={form.title}
                      onChange={(e) => updateField('title', e.target.value)}
                    />
                  </div>

                  {/* Review Message */}
                  <div className={styles.fieldGroup}>
                    <div className={styles.labelRow}>
                      <label htmlFor="review-comment" className={styles.fieldLabel}>
                        {t('reviews_page_field_comment', 'Your Review')}{' '}
                        <span className={styles.requiredMark}>*</span>
                      </label>
                      <span className={styles.charCounter}>{form.comment.length} / 1200</span>
                    </div>
                    <textarea
                      id="review-comment"
                      name="comment"
                      rows={5}
                      required
                      maxLength={1200}
                      placeholder={t(
                        'reviews_page_placeholder_comment',
                        'Tell us about your guides, itinerary, Nile voyage, or favorite moments...'
                      )}
                      className={`${styles.textarea} ${fieldErrors.comment ? styles.inputError : ''}`}
                      value={form.comment}
                      onChange={(e) => updateField('comment', e.target.value)}
                    />
                    {fieldErrors.comment && (
                      <span className={styles.fieldError}>{fieldErrors.comment}</span>
                    )}
                  </div>

                  <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
                    {isSubmitting && <span className={styles.spinner} aria-hidden="true" />}
                    <span>
                      {isSubmitting
                        ? t('reviews_page_submitting', 'Publishing Review...')
                        : t('reviews_page_submit_btn', 'Publish Review')}
                    </span>
                  </button>
                </form>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </div>
  );
}
