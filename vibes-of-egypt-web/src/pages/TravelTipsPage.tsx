import React from 'react';
import { Link } from 'react-router-dom';
import { Container, SectionHeading } from '@/components/ui';
import { PageHero } from '@/components/common/PageHero';
import { PAGE_COVERS } from '@/constants/pageCovers';
import { ArticleCard } from '@/components/cards';
import { fetchJournalArticles } from '@/services/catalogService';
import { useAsyncData } from '@/hooks/useAsyncData';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './TravelTips.module.css';

const ESSENTIAL_TIPS = [
  {
    icon: '☀️',
    category: 'Seasons & Climate',
    title: 'Best Time to Visit Egypt',
    summary:
      'October through April offers golden, comfortable days (20°C–28°C) ideal for Cairo, Luxor, and Nile cruising. May to September is perfect for Red Sea coral reefs and coastal resorts.',
    bullets: [
      'Peak cultural season: November – February (book Nile dahabiyas early)',
      'Shoulder sweet spot: October, March, and April for mild skies & lighter crowds',
      'Red Sea diving & beaches: Warm waters year-round (22°C–29°C)',
    ],
  },
  {
    icon: '🛂',
    category: 'Entry & Logistics',
    title: 'Visas, Passports & Arrival',
    summary:
      'Most nationalities can obtain a 30-day tourist e-Visa online prior to travel or purchase a visa-on-arrival sticker at Cairo, Luxor, or Hurghada airports ($25 USD cash).',
    bullets: [
      'Passport must be valid for at least 6 months beyond your arrival date',
      'Keep crisp USD or EUR notes for airport visa kiosks if not using e-Visa',
      'Private VIP meet-and-assist fast-tracks immigration & luggage collection',
    ],
  },
  {
    icon: '👗',
    category: 'Culture & Etiquette',
    title: 'Dress Code & Sacred Sites',
    summary:
      'Egypt is warm and welcoming. Breathable linen and cotton in light colors keep you cool while respectful coverage is appreciated in mosques, churches, and traditional bazaars.',
    bullets: [
      'Pack comfortable closed-toe walking shoes for temple stones & desert sand',
      'Carry a lightweight scarf for mosques and sun protection in Upper Egypt',
      'Bring a light jacket for winter evenings on the Nile sun deck',
    ],
  },
  {
    icon: '💳',
    category: 'Money & Tipping',
    title: 'Currency & Baksheesh Guide',
    summary:
      'The Egyptian Pound (EGP) is used for markets and local cafes, while luxury hotels and curated tours accept major cards. Small tips (baksheesh) are a cherished gesture of hospitality.',
    bullets: [
      'Keep small EGP notes (20–50 EGP) for restroom attendants and porters',
      'ATMs are widely available at airports, hotels, and major cities',
      'Negotiating kindly is expected in Khan El Khalili and local souks',
    ],
  },
  {
    icon: '💧',
    category: 'Health & Comfort',
    title: 'Hydration & Sun Care',
    summary:
      'Desert air is dry even in winter. Stay hydrated with sealed bottled water, wear high-SPF sunscreen, and pace temple visits early in the morning.',
    bullets: [
      'Drink only sealed bottled or filtered water (provided in all our vehicles)',
      'Schedule Valley of the Kings & Giza Plateau visits at sunrise',
      'Pack polarized sunglasses, lip balm, and electrolyte packets',
    ],
  },
  {
    icon: '📸',
    category: 'Photography & Tech',
    title: 'Cameras, Power & Connectivity',
    summary:
      'Smartphone photography is free at most monuments, though flash is prohibited inside tombs to protect ancient pigments. Egypt uses European Type C/F 220V plugs.',
    bullets: [
      'Pick up a local eSIM or airport SIM (Vodafone/Orange) for fast 4G/5G',
      'Never use flash inside royal tombs or museum mummy halls',
      'Drones are strictly prohibited without prior government clearance',
    ],
  },
];

export default function TravelTipsPage() {
  const { data: articles } = useAsyncData(() => fetchJournalArticles(), [], []);

  usePageMeta({
    title: 'Egypt Travel & Tips — Insider Advice & Curated Guides',
    description:
      'Essential Egypt travel tips, seasonal advice, visa guidance, cultural etiquette, and expert articles from our resident Egyptologists.',
  });

  return (
    <div className={styles.pageWrap}>
      <PageHero
        overline="Insider Knowledge"
        title="Egypt Travel & Tips"
        subtitle="Everything you need to know before your journey—from seasonal timing and visa essentials to cultural etiquette and Egyptologist guides."
        imageUrl={PAGE_COVERS.travelTips.url}
        imageAlt={PAGE_COVERS.travelTips.alt}
        objectPosition={PAGE_COVERS.travelTips.objectPosition}
      />

      {/* Essential Travel Tips Grid */}
      <section className={styles.tipsSection}>
        <Container size="standard">
          <SectionHeading
            overline="Before You Go"
            title="Essential Egypt Travel Advice"
            subtitle="Practical wisdom curated by our resident Egyptologists and private travel designers."
            align="center"
          />

          <div className={styles.tipsGrid}>
            {ESSENTIAL_TIPS.map((tip) => (
              <article key={tip.title} className={styles.tipCard}>
                <div className={styles.tipHeader}>
                  <span className={styles.tipIcon}>{tip.icon}</span>
                  <span className={styles.tipCategory}>{tip.category}</span>
                </div>
                <h3 className={styles.tipTitle}>{tip.title}</h3>
                <p className={styles.tipSummary}>{tip.summary}</p>
                <ul className={styles.tipBullets}>
                  {tip.bullets.map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* Editorial Guides & Articles */}
      {articles && articles.length > 0 && (
        <section className={styles.articlesSection}>
          <Container size="standard">
            <SectionHeading
              overline="Travel Journal & Guides"
              title="In-Depth Stories & Field Notes"
              subtitle="Explore deeper essays, historical primers, and destination playbooks."
              align="center"
            />
            <div className={styles.articlesGrid}>
              {articles.map((art) => (
                <ArticleCard key={art.id} article={art} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Concierge CTA */}
      <section className={styles.ctaSection}>
        <Container size="standard">
          <div className={styles.ctaBox}>
            <h2 className={styles.ctaTitle}>Have a Specific Question About Your Trip?</h2>
            <p className={styles.ctaText}>
              Our Cairo-based travel designers are available to help with custom routes, family logistics, and seasonal timing.
            </p>
            <div className={styles.ctaActions}>
              <Link to="/plan-your-trip" className={styles.primaryBtn}>
                Plan Your Custom Journey
              </Link>
              <Link to="/faq" className={styles.secondaryBtn}>
                Browse Full FAQ
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
