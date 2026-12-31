import React, { useMemo, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Container, Button, FormField } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { ApiClientError } from '@/api/client';
import { submitContactInquiry } from '@/services/inquiriesService';
import { usePageMeta } from '@/hooks/usePageMeta';
import { useJsonLd } from '@/hooks/useJsonLd';
import { buildBreadcrumbListSchema } from '@/utils/structuredData';
import styles from './Contact.module.css';

export default function ContactPage() {
  const { language, t } = useLanguage();

  usePageMeta({
    title: t('nav_contact', 'Contact Us'),
    description: t(
      'contact_hero_subtitle',
      'Our travel designers and guest experience managers are available 24/7 to answer your inquiries, customize itineraries, and ensure a seamless Egyptian journey.'
    )
  });

  const breadcrumbSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbListSchema(
          [
            { name: t('nav_home', 'Home'), path: '/' },
            { name: t('nav_contact', 'Contact Us'), path: '/contact' },
          ],
          language
        ),
      ],
    }),
    [language, t]
  );
  useJsonLd('page-schema', breadcrumbSchema);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
    website: '' // Anti-bot honeypot
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submissionMode, setSubmissionMode] = useState<'production' | 'dev'>('production');
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedPhone = formData.phone.trim();
    const trimmedMessage = formData.message.trim();

    if (trimmedName.length < 2) {
      newErrors.name = t('contact_err_name', 'Please provide your name (at least 2 characters).');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = t('contact_err_email', 'Please provide a valid email address.');
    }
    if (trimmedPhone && (trimmedPhone.length < 6 || !/^[+\d\s().-]+$/.test(trimmedPhone))) {
      newErrors.phone = t('contact_err_phone', 'Please provide a valid phone number.');
    }
    if (trimmedMessage.length < 10) {
      newErrors.message = t(
        'contact_err_message',
        'Please provide a message with at least 10 characters.'
      );
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    setSubmissionError(null);

    try {
      const result = await submitContactInquiry({
        fullName: formData.name,
        email: formData.email,
        phone: formData.phone || undefined,
        message: formData.message,
        inquiryType: 'general',
        ...(formData.website ? { website: formData.website } : {})
      });
      setSubmissionMode(result.mode);
      setSubmitted(true);
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        if (err.status === 400 && Object.keys(err.fieldErrors).length > 0) {
          const mappedErrors: Record<string, string> = {};
          if (err.fieldErrors.fullName) mappedErrors.name = err.fieldErrors.fullName;
          if (err.fieldErrors.email) mappedErrors.email = err.fieldErrors.email;
          if (err.fieldErrors.phone) mappedErrors.phone = err.fieldErrors.phone;
          if (err.fieldErrors.message) mappedErrors.message = err.fieldErrors.message;
          setErrors(prev => ({ ...prev, ...mappedErrors }));
          setSubmissionError(
            t('contact_err_review', 'Please review the highlighted fields below and try again.')
          );
        } else if (err.isRateLimited) {
          setSubmissionError(err.message);
        } else {
          setSubmissionError(err.message);
        }
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : t('contact_err_generic', 'Failed to send your message. Please try again.');
        setSubmissionError(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline={t('contact_hero_overline', 'Bespoke Concierge & Support')}
        title={t('nav_contact', 'Contact Us')}
        subtitle={t(
          'contact_hero_subtitle',
          'Our travel designers and guest experience managers are available 24/7 to answer your inquiries, customize itineraries, and ensure a seamless Egyptian journey.'
        )}
        imageUrl={PAGE_COVERS.contact.url}
        imageAlt={PAGE_COVERS.contact.alt}
        objectPosition={PAGE_COVERS.contact.objectPosition}
      />

      {/* Contact Content */}
      <section className={styles.contentSection}>
        <Container size="standard" className={styles.layout}>
          <div className={styles.infoCol}>
            <span className={styles.sectionOverline}>
              {t('contact_info_overline', 'Direct Communications')}
            </span>
            <h2 className={styles.infoTitle}>
              {t('contact_info_title', 'Connect with Our Concierge')}
            </h2>
            <p className={styles.infoText}>
              {t(
                'contact_info_text',
                'Whether you are ready to book a private Dahabiya charter or simply wish to understand the best season for desert stargazing, we look forward to assisting you.'
              )}
            </p>

            <div className={styles.contactDetails}>
              <div className={styles.detailItem}>
                <span className={styles.detailIcon}>📍</span>
                <div>
                  <div className={styles.detailLabel}>{t('contact_hq_label', 'Headquarters')}</div>
                  <div className={styles.detailValue}>
                    {t('contact_hq_value', 'Luxor, Mohamed Farid Street, Egypt')}
                  </div>
                </div>
              </div>

              <div className={styles.detailItem}>
                <span className={styles.detailIcon}>📞</span>
                <div>
                  <div className={styles.detailLabel}>
                    {t('contact_phone_label', 'Direct Telephone & WhatsApp')}
                  </div>
                  <div className={styles.detailValue}>
                    <a href="tel:+201010004831">+20 10 1000 4831</a>
                  </div>
                </div>
              </div>

              <div className={styles.detailItem}>
                <span className={styles.detailIcon}>✉️</span>
                <div>
                  <div className={styles.detailLabel}>
                    {t('contact_email_label', 'Electronic Concierge')}
                  </div>
                  <div className={styles.detailValue}>
                    <a href="mailto:info@vibesofegypt.com">info@vibesofegypt.com</a>
                  </div>
                </div>
              </div>

              <div className={styles.detailItem}>
                <span className={styles.detailIcon}>🏛️</span>
                <div>
                  <div className={styles.detailLabel}>
                    {t('contact_license_label', 'Tourism Ministry License')}
                  </div>
                  <div className={styles.detailValue}>
                    {t('contact_license_value', 'Class A Operator Lic. #2948')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className={styles.formCol}>
            {submitted ? (
              <div
                style={{
                  background: 'var(--color-bg-primary)',
                  padding: '3rem 2rem',
                  borderRadius: '16px',
                  textAlign: 'center',
                  boxShadow: 'var(--shadow-card)',
                  border: '1px solid var(--color-gray-200)'
                }}
              >
                <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '1rem' }}>✨</span>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', marginBottom: '0.75rem' }}>
                  {t('contact_success_title', 'Message Received')}
                </h3>
                <p style={{ color: 'var(--color-gray-600)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                  {t('contact_success_body_1', 'Thank you,')} <strong>{formData.name}</strong>.{' '}
                  {t(
                    'contact_success_body_2',
                    'Our concierge desk will review your inquiry and reply within 12 hours to'
                  )}{' '}
                  <strong>{formData.email}</strong>.
                </p>

                {submissionMode === 'dev' && (
                  <div
                    style={{
                      background: 'rgba(217, 119, 6, 0.1)',
                      color: 'var(--color-egyptian-gold, #b45309)',
                      border: '1px dashed var(--color-egyptian-gold, #d97706)',
                      borderRadius: '8px',
                      padding: '0.75rem 1rem',
                      marginBottom: '1.5rem',
                      fontSize: '0.8125rem'
                    }}
                  >
                    🛠️ <strong>Mock Mode:</strong> Form submission logged to browser console.
                  </div>
                )}

                <Button
                  variant="primary"
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({ name: '', email: '', phone: '', message: '', website: '' });
                    setSubmissionError(null);
                  }}
                >
                  {t('contact_success_another', 'Send Another Message')}
                </Button>
              </div>
            ) : (
              <form className={styles.contactForm} onSubmit={handleSubmit} noValidate>
                <h3 className={styles.formHeading}>
                  {t('contact_form_heading', 'Send an Inquiry')}
                </h3>

                {/* Invisible honeypot field to trap automated spam bots */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '-10000px',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden'
                  }}
                >
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.website}
                    onChange={e => setFormData(prev => ({ ...prev, website: e.target.value }))}
                  />
                </div>

                {submissionError && (
                  <div
                    role="alert"
                    style={{
                      background: '#fee2e2',
                      color: '#991b1b',
                      border: '1px solid #f87171',
                      borderRadius: '8px',
                      padding: '0.75rem 1rem',
                      marginBottom: '1rem',
                      fontSize: '0.875rem'
                    }}
                  >
                    ⚠️ {submissionError}
                  </div>
                )}

                <FormField
                  label={t('contact_field_name', 'Your Name')}
                  htmlFor="contact-name"
                  errorId="contact-name-error"
                  required
                  error={errors.name}
                >
                  <input
                    id="contact-name"
                    type="text"
                    maxLength={120}
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    value={formData.name}
                    onChange={e => {
                      setFormData(prev => ({ ...prev, name: e.target.value }));
                      if (errors.name) setErrors(prev => ({ ...prev, name: '' }));
                    }}
                    placeholder={t('contact_placeholder_name', 'e.g. Lord Harrington')}
                    className={styles.input}
                  />
                </FormField>

                <FormField
                  label={t('contact_field_email', 'Email Address')}
                  htmlFor="contact-email"
                  errorId="contact-email-error"
                  required
                  error={errors.email}
                >
                  <input
                    id="contact-email"
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    value={formData.email}
                    onChange={e => {
                      setFormData(prev => ({ ...prev, email: e.target.value }));
                      if (errors.email) setErrors(prev => ({ ...prev, email: '' }));
                    }}
                    placeholder={t('contact_placeholder_email', 'harrington@example.com')}
                    className={styles.input}
                  />
                </FormField>

                <FormField
                  label={t('contact_field_phone', 'Phone / WhatsApp Number')}
                  htmlFor="contact-phone"
                  errorId="contact-phone-error"
                  error={errors.phone}
                >
                  <input
                    id="contact-phone"
                    type="tel"
                    maxLength={30}
                    autoComplete="tel"
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                    value={formData.phone}
                    onChange={e => {
                      setFormData(prev => ({ ...prev, phone: e.target.value }));
                      if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }));
                    }}
                    placeholder={t('contact_placeholder_phone', '+1 (555) 019-2834')}
                    className={styles.input}
                  />
                </FormField>

                <FormField
                  label={t('contact_field_message', 'Message / Trip Details')}
                  htmlFor="contact-message"
                  errorId="contact-message-error"
                  required
                  error={errors.message}
                >
                  <textarea
                    id="contact-message"
                    rows={4}
                    maxLength={3000}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    value={formData.message}
                    onChange={e => {
                      setFormData(prev => ({ ...prev, message: e.target.value }));
                      if (errors.message) setErrors(prev => ({ ...prev, message: '' }));
                    }}
                    placeholder={t(
                      'contact_placeholder_message',
                      'How may we assist your upcoming voyage to Egypt?'
                    )}
                    className={styles.textarea}
                  />
                </FormField>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? t('contact_btn_submitting', 'Transmitting Message...')
                    : t('contact_btn_submit', 'Send Message')}
                </Button>
              </form>
            )}
          </div>
        </Container>
      </section>
    </div>
  );
}
