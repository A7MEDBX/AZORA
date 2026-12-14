import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  ArticleCard,
  CruiseCard,
  DestinationCard,
  ExperienceCard,
  PackageCard,
  TourCard,
} from '../src/components/cards';
import { FloatingActions } from '../src/components/layout/FloatingActions';
import { ReviewsSection } from '../src/components/ui/ReviewsSection';
import { LanguageProvider } from '../src/context/LanguageContext';
import type {
  Cruise,
  Destination,
  Experience,
  JournalArticle,
  PackageTour,
  Review,
  Tour,
} from '../src/types';

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <MemoryRouter>
      <LanguageProvider>{ui}</LanguageProvider>
    </MemoryRouter>
  );
}

describe('Catalog Cards (Slug routing, rendering, and pricing)', () => {
  it('renders DestinationCard linking via slug (not UUID)', () => {
    const dest: Destination = {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'luxor',
      name: 'Luxor',
      category: 'Ancient Wonders',
      image: '/images/luxor.jpg',
      shortDescription: 'Open-air museum of ancient Thebes.',
      description: 'Full description',
      highlights: ['Karnak Temple', 'Valley of the Kings'],
      startingPrice: 280,
      tourCount: 4,
    };

    renderWithProviders(<DestinationCard destination={dest} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/destinations/luxor');
    expect(screen.getByText('Luxor')).toBeInTheDocument();
  });

  it('renders TourCard with slug link, discount badge, and original price', () => {
    const tour: Tour = {
      id: '22222222-2222-4222-8222-222222222222',
      slug: 'giza-pyramids-tour',
      title: 'Giza Pyramids Private Tour',
      destinationId: '11111111-1111-4111-8111-111111111111',
      destinationName: 'Cairo & Giza',
      category: 'Private Tour',
      duration: '8 Hours',
      price: 152,
      originalPrice: 190,
      discount: '20% OFF',
      rating: 4.9,
      image: '/images/giza.jpg',
      overview: 'Private Egyptologist tour.',
      highlights: ['Great Pyramid', 'Sphinx'],
    };

    renderWithProviders(<TourCard tour={tour} />);
    expect(screen.getByText('Giza Pyramids Private Tour')).toBeInTheDocument();
    expect(screen.getByText('20% OFF')).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links.some((l) => l.getAttribute('href') === '/tours/giza-pyramids-tour')).toBe(true);
  });

  it('renders PackageCard, CruiseCard, ExperienceCard, and ArticleCard with slug URLs', () => {
    const pkg: PackageTour = {
      id: '33333333-3333-4333-8333-333333333333',
      slug: 'pharaohs-grand-tour',
      title: 'Pharaohs Grand Tour',
      category: 'Luxury',
      duration: '8 Days / 7 Nights',
      durationDays: 8,
      price: 2450,
      image: '/images/pkg.jpg',
      overview: 'Cairo, Luxor, and Aswan.',
      highlights: ['5-Star Nile Cruise'],
      itinerary: [],
    };
    const cruise: Cruise = {
      id: '44444444-4444-4444-8444-444444444444',
      slug: 'sanctuary-sun-boat',
      title: 'Sanctuary Sun Boat IV',
      route: 'Luxor to Aswan',
      duration: '4 Nights',
      price: 1800,
      image: '/images/cruise.jpg',
      description: 'Luxury Nile cruiser.',
      highlights: ['Private Balcony'],
    };
    const exp: Experience = {
      id: '55555555-5555-4555-8555-555555555555',
      slug: 'luxor-hot-air-balloon',
      title: 'Luxor Sunrise Balloon',
      category: 'Adventure',
      location: 'Luxor',
      duration: '3 Hours',
      price: 220,
      image: '/images/balloon.jpg',
      description: 'Float above the Valley of the Kings.',
      highlights: ['Sunrise View'],
    };
    const article: JournalArticle = {
      id: '66666666-6666-4666-8666-666666666666',
      slug: 'best-time-to-visit-egypt',
      title: 'Best Time to Visit Egypt',
      category: 'Travel Tips',
      excerpt: 'Plan around the Nile seasons.',
      image: '/images/journal.jpg',
      readTime: '5 min read',
      date: '2026-01-15',
      content: ['Autumn and winter are ideal.'],
    };

    renderWithProviders(
      <>
        <PackageCard pkg={pkg} />
        <CruiseCard cruise={cruise} />
        <ExperienceCard experience={exp} />
        <ArticleCard article={article} />
      </>
    );

    const hrefs = screen.getAllByRole('link').map((l) => l.getAttribute('href'));
    expect(hrefs).toContain('/packages/pharaohs-grand-tour');
    expect(hrefs).toContain('/nile-cruises/sanctuary-sun-boat');
    expect(hrefs).toContain('/experiences/luxor-hot-air-balloon');
    expect(hrefs).toContain('/journal/best-time-to-visit-egypt');
  });
});

describe('ReviewsSection & FloatingActions', () => {
  it('renders ReviewsSection aggregate rating and paginates when >3 reviews', () => {
    const reviews: Review[] = [
      { id: '1', author: 'Alice', country: 'UK', rating: 5, text: 'Unforgettable!' },
      { id: '2', author: 'Bob', country: 'USA', rating: 5, text: 'Wonderful guide.' },
      { id: '3', author: 'Clara', country: 'France', rating: 4, text: 'Great Nile cruise.' },
      { id: '4', author: 'David', country: 'Germany', rating: 5, text: 'Second page review.' },
    ];

    renderWithProviders(<ReviewsSection reviews={reviews} />);
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.queryByText('David')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Next reviews'));
    expect(screen.getByText('David')).toBeInTheDocument();
  });

  it('renders FloatingActions with WhatsApp link and Back-to-Top scroll button', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    renderWithProviders(<FloatingActions />);

    const whatsappLink = screen.getByLabelText('Chat with Concierge on WhatsApp');
    expect(whatsappLink).toHaveAttribute('href', expect.stringContaining('https://wa.me/'));
    expect(whatsappLink).toHaveAttribute('target', '_blank');

    fireEvent.click(screen.getByLabelText('Back to top'));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    scrollToSpy.mockRestore();
  });
});
