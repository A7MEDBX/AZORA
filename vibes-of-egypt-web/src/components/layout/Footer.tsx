import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';
import { Container } from '@/components/ui/Container';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { VisaLogo, MastercardLogo, PayPalLogo } from '@/components/ui/PaymentLogos';
import styles from './Footer.module.css';

export const Footer: React.FC = () => {
  const { t, localizePath } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <div className={styles.footerWrapper}>
      {/* Executive 4-Column Main Footer */}
      <footer className={styles.footer}>
        <Container size="standard" className={styles.footerInner}>
          {/* Column 1: Brand, Statement, Social Media & Compact Payment Logos */}
          <div className={styles.brandCol}>
            <BrandLogo tagline={t('hero_badge', 'Curated Egyptian Luxury')} />
            <p className={styles.brandDescription}>
              {t(
                'footer_about_text',
                'Vibes of Egypt crafts private Egyptologist-led tours, luxury Nile Dahabiya charters, and tailor-made journeys across timeless Egypt.'
              )}
            </p>
            <span className={styles.licenseTag}>
              {t('footer_license_tag', 'Egyptian Ministry of Tourism Lic. #2948')}
            </span>

            <div className={styles.socialRow} aria-label="Social Media">
              <a
                href="https://www.instagram.com/vibesofegypt2026?hvrq=MXRwNzMxMW4wOHA="
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="Instagram"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/share/19zvccL6kF/?mibextid=wwXIfr"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="Facebook"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                </svg>
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="TikTok"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                </svg>
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="YouTube"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
              <a
                href="https://www.viator.com"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="Viator"
                title="Viator"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M4.2 6h3.5l4.3 10.6L16.3 6h3.5L13.7 20h-3.4L4.2 6z" />
                  <circle cx="12" cy="4.2" r="1.7" />
                </svg>
              </a>
              <a
                href="https://www.tripadvisor.com"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="Tripadvisor"
                title="Tripadvisor"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2.5 8.5c2.6-2 5.9-3 9.5-3s6.9 1 9.5 3" />
                  <circle cx="7.2" cy="13.5" r="4.2" />
                  <circle cx="16.8" cy="13.5" r="4.2" />
                  <circle cx="7.2" cy="13.5" r="1.4" fill="currentColor" stroke="none" />
                  <circle cx="16.8" cy="13.5" r="1.4" fill="currentColor" stroke="none" />
                  <path d="M10.7 16.4 12 18.6l1.3-2.2" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://www.getyourguide.com"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.socialBtn}
                aria-label="GetYourGuide"
                title="GetYourGuide"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z" />
                  <path d="M14.3 9.8h-2.5v1.6h1.2a1.8 1.8 0 1 1-.6-2.4" />
                </svg>
              </a>
            </div>

            {/* Compact Accepted Payment Logos under Social Media */}
            <div className={styles.footerPaymentsWrap} aria-label="Accepted payment methods">
              <span className={styles.footerPaymentsLabel}>{t('footer_we_accept', 'We Accept')}</span>
              <div className={styles.footerPaymentsRow}>
                <VisaLogo variant="dark" className={styles.footerPayVisa} />
                <MastercardLogo variant="dark" className={styles.footerPayMaster} />
                <PayPalLogo variant="dark" className={styles.footerPayPaypal} />
              </div>
            </div>
          </div>

          {/* Column 2: Explore */}
          <div className={styles.col}>
            <p className={styles.colHeading}>{t('footer_explore', 'Explore')}</p>
            <ul className={styles.linkList}>
              <li><Link to={localizePath('/destinations')}>{t('nav_destinations', 'Destinations')}</Link></li>
              <li><Link to={localizePath('/tours')}>{t('nav_private_tours', 'Private Tours')}</Link></li>
              <li><Link to={localizePath('/packages')}>{t('nav_packages', 'Tour Packages')}</Link></li>
              <li><Link to={localizePath('/nile-cruises')}>{t('nav_cruises', 'Nile Cruises')}</Link></li>
              <li><Link to={localizePath('/experiences')}>{t('nav_experiences', 'Experiences')}</Link></li>
              <li><Link to={localizePath('/special-offers')}>{t('nav_offers', 'Special Offers')}</Link></li>
              <li><Link to={localizePath('/filter')}>Smart Filter</Link></li>
            </ul>
          </div>

          {/* Column 3: Company & Support */}
          <div className={styles.col}>
            <p className={styles.colHeading}>{t('footer_company', 'Company & Support')}</p>
            <ul className={styles.linkList}>
              <li><Link to={localizePath('/about')}>{t('nav_about', 'About Us')}</Link></li>
              <li><Link to={localizePath('/reviews')}>{t('nav_reviews', 'Guest Reviews')}</Link></li>
              <li><Link to={localizePath('/journal')}>{t('nav_journal', 'Travel Journal')}</Link></li>
              <li><Link to={localizePath('/travel-tips')}>{t('nav_travel_tips', 'Travel Tips')}</Link></li>
              <li><Link to={localizePath('/plan-your-trip')}>{t('btn_plan_trip', 'Plan Your Journey')}</Link></li>
              <li><Link to={localizePath('/faq')}>{t('nav_faq', 'FAQ')}</Link></li>
              <li><Link to={localizePath('/contact')}>{t('nav_contact', 'Contact Us')}</Link></li>
              <li><Link to={localizePath('/privacy-policy')}>{t('footer_privacy', 'Privacy Policy')}</Link></li>
              <li><Link to={localizePath('/cancellation-policy')}>{t('footer_cancellation', 'Cancellation Policy')}</Link></li>
            </ul>
          </div>

          {/* Column 4: Contact & Location */}
          <div className={styles.col}>
            <p className={styles.colHeading}>{t('footer_contact', 'Contact & Location')}</p>
            <ul className={styles.contactList}>
              <li className={styles.contactItem}>
                <svg className={styles.contactIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <div className={styles.contactText}>
                  <a href="tel:+201010004831">+20 10 1000 4831</a>
                  <a
                    href="https://wa.me/201010004831"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.contactSubLink}
                  >
                    {t('footer_whatsapp_concierge', 'WhatsApp Concierge')}
                  </a>
                </div>
              </li>

              <li className={styles.contactItem}>
                <svg className={styles.contactIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <div className={styles.contactText}>
                  <a href="mailto:info@vibesofegypt.com">info@vibesofegypt.com</a>
                </div>
              </li>

              <li className={styles.contactItem}>
                <svg className={styles.contactIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <div className={styles.contactText}>
                  <span>{t('footer_address_line1', 'Luxor, Mohamed Farid Street')}</span>
                  <span className={styles.contactSub}>{t('footer_address_line2', 'Arab Republic of Egypt')}</span>
                </div>
              </li>

              <li className={styles.contactItem}>
                <svg className={styles.contactIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <div className={styles.contactText}>
                  <span>{t('footer_hours_title', '24/7 Dedicated Concierge')}</span>
                  <span className={styles.contactSub}>{t('footer_hours_sub', 'Office: Sun – Thu, 9:00 AM – 7:00 PM EET')}</span>
                </div>
              </li>
            </ul>
          </div>
        </Container>

        {/* Bottom Legal & Copyright Bar */}
        <div className={styles.copyrightBar}>
          <Container size="standard" className={styles.copyrightInner}>
            <span className={styles.copyrightText}>
              © {currentYear} Vibes of Egypt. {t('footer_copyright_rights', 'All rights reserved.')}
            </span>

            <nav className={styles.legalLinks} aria-label="Legal">
              <Link to={localizePath('/terms-and-conditions')}>{t('footer_terms', 'Terms & Conditions')}</Link>
            </nav>
          </Container>
        </div>
      </footer>
    </div>
  );
};
