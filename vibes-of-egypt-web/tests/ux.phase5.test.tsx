import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext';
import { Accordion } from '../src/components/ui/Accordion';
import { BrandLogo } from '../src/components/ui/BrandLogo';
import { Modal } from '../src/components/ui/Modal';
import { LanguageSelector } from '../src/components/layout/LanguageSelector';
import { TourDetailTemplate } from '../src/templates/TourDetailTemplate';
import { PackageDetailTemplate } from '../src/templates/PackageDetailTemplate';
import { TripPlanner } from '../src/features/trip-planner/TripPlanner';
import { SearchFeature } from '../src/features/search/SearchFeature';
import * as catalogService from '../src/services/catalogService';
import type { PackageTour, Tour } from '../src/types';

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <LanguageProvider>{ui}</LanguageProvider>
    </MemoryRouter>
  );
}

describe('Phase 5 UX & Accessibility Regression Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('wires Accordion triggers and panels with aria-controls, role="region", and aria-labelledby', () => {
    renderWithProviders(
      <Accordion
        items={[
          { question: 'Are all tours private?', answer: 'Yes, 100% private.' },
          { question: 'Can we customize dates?', answer: 'Yes, fully flexible.' },
        ]}
        defaultOpenIndex={0}
      />
    );

    const firstTrigger = screen.getByRole('button', { name: /Are all tours private/i });
    expect(firstTrigger).toHaveAttribute('aria-expanded', 'true');
    const panelId = firstTrigger.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();

    const region = screen.getByRole('region', { name: /Are all tours private/i });
    expect(region).toHaveAttribute('id', panelId!);
  });

  it('renders Modal with aria-labelledby and closes on Escape key', () => {
    const onClose = vi.fn();
    renderWithProviders(
      <Modal isOpen title="Booking Details" onClose={onClose}>
        <button type="button">Action Inside Modal</button>
      </Modal>
    );

    const dialog = screen.getByRole('dialog', { name: 'Booking Details' });
    expect(dialog).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('eliminates redundant BrandLogo alt text and includes visible code in LanguageSelector aria-label', () => {
    renderWithProviders(
      <>
        <BrandLogo />
        <LanguageSelector />
      </>
    );

    const logoLink = screen.getByRole('link', { name: /Vibes of Egypt/i });
    const img = logoLink.querySelector('img');
    expect(img).toHaveAttribute('alt', '');

    const langBtn = screen.getByRole('button', { name: /^EN\s—/i });
    expect(langBtn).toBeInTheDocument();
  });

  it('never displays fabricated fallback review counts (640/420) and exposes labeled Tour controls + sticky mobile bar', () => {
    const tour: Tour = {
      id: 't-1',
      slug: 'giza-day-tour',
      title: 'Giza Pyramids Private Day',
      category: 'Private Tour',
      duration: '8 Hours',
      price: 195,
      rating: 4.9,
      image: '/images/giza.jpg',
      description: 'Private tour of the Great Pyramids.',
      highlights: ['Great Pyramid'],
      included: ['Private Egyptologist'],
      excluded: ['Gratuities'],
      itinerary: [],
    };

    const { unmount } = renderWithProviders(<TourDetailTemplate tour={tour} reviews={[]} />);
    expect(screen.queryByText(/640/)).not.toBeInTheDocument();

    const dateInput = screen.getByLabelText(/Select Preferred Date/i);
    expect(dateInput).toHaveAttribute('min');
    expect(screen.getByLabelText(/Party Size/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Book This Tour/i }).length).toBeGreaterThanOrEqual(2);
    unmount();

    const pkg: PackageTour = {
      id: 'p-1',
      slug: 'classic-8-day',
      title: '8-Day Classic Egypt',
      duration: '8 Days / 7 Nights',
      durationDays: 8,
      durationNights: 7,
      category: 'Signature',
      price: 1850,
      rating: 5,
      image: '/images/pkg.jpg',
      route: 'Cairo • Luxor • Aswan',
      hotels: '5-Star Hotels',
      destinationsCovered: ['Cairo', 'Luxor'],
      description: 'Classic Egypt circuit.',
      highlights: ['Nile Cruise'],
      dailyItinerary: [],
      accommodation: '5-Star',
      inclusions: ['Domestic flights'],
      exclusions: ['International airfare'],
    };

    renderWithProviders(<PackageDetailTemplate packageData={pkg} reviews={[]} />);
    expect(screen.queryByText(/420/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Cancellation Policy/i })).toBeInTheDocument();
  });

  it('exposes keyboard-accessible button cards and labeled contact fields in TripPlanner Custom Mode', async () => {
    vi.spyOn(catalogService, 'fetchDestinations').mockResolvedValue([
      {
        id: 'd1',
        slug: 'cairo-giza',
        name: 'Cairo & Giza',
        tagline: 'Pyramids',
        category: 'Ancient',
        image: '/c.jpg',
        heroImage: '/c.jpg',
        tourCount: 4,
        startingPrice: 120,
        description: 'Cairo',
        highlights: [],
        gallery: [],
        bestTimeToVisit: 'Oct-Apr',
      },
    ]);

    renderWithProviders(<TripPlanner />, ['/plan-your-trip']);

    // Step 1 -> Step 2 (Dates & Duration)
    fireEvent.click(screen.getByRole('button', { name: /Continue to/i }));
    const durCard = screen.getByRole('button', { name: /4 - 7 Days/i });
    expect(durCard).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(durCard);
    expect(durCard).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(/Preferred Travel Dates/i)).toHaveAttribute('min');

    // Step 2 -> Step 3 (Travel Party)
    fireEvent.click(screen.getByRole('button', { name: /Continue to/i }));
    const familyCard = screen.getByRole('button', { name: /Family with Children/i });
    fireEvent.click(familyCard);
    expect(familyCard).toHaveAttribute('aria-pressed', 'true');

    // Step 3 -> Step 4 -> Step 5 -> Step 6 (Contact Info)
    fireEvent.click(screen.getByRole('button', { name: /Continue to/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to/i }));

    const nameInput = screen.getByLabelText(/Full Name/i);
    expect(nameInput).toHaveAttribute('autocomplete', 'name');
    fireEvent.change(nameInput, { target: { value: 'Nadia Mansour' } });

    // Trigger validation with missing email/phone -> preserves name and shows alert
    fireEvent.click(screen.getByRole('button', { name: /Continue to/i }));
    const alerts = await screen.findAllByRole('alert');
    expect(alerts.length).toBeGreaterThan(0);
    expect(nameInput).toHaveValue('Nadia Mansour');
  });

  it('shows a clear error alert with Retry button when catalog search fails', async () => {
    const searchSpy = vi
      .spyOn(catalogService, 'searchCatalogApi')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce([]);

    renderWithProviders(<SearchFeature />, ['/search?q=cairo']);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/could not complete your search/i);

    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    await waitFor(() => {
      expect(searchSpy).toHaveBeenCalledTimes(2);
    });
  });
});
