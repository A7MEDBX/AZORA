import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../src/context/LanguageContext';
import type { Review, ReviewsSummary } from '../src/types';

const mockFetchReviewsWithSummary = vi.fn();
const mockSubmitPublicReview = vi.fn();

vi.mock('../src/services/catalogService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/catalogService')>();
  return {
    ...actual,
    fetchReviewsWithSummary: (...args: unknown[]) => mockFetchReviewsWithSummary(...args),
    submitPublicReview: (...args: unknown[]) => mockSubmitPublicReview(...args),
  };
});

import ReviewsPage from '../src/pages/ReviewsPage';

const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    author: 'Claire Bennett',
    rating: 5,
    date: 'November 2026',
    location: 'London, UK',
    title: 'Seamless Nile Journey',
    text: 'Every temple visit felt calm, private, and deeply illuminating.',
    tourOrCruiseName: '4-Night Luxury Nile Cruise',
    featured: true,
    createdAt: '2026-11-15T10:00:00.000Z',
  },
  {
    id: 'rev-2',
    author: 'Marco Rossi',
    rating: 4,
    date: 'October 2026',
    location: 'Milan, Italy',
    text: 'Great drivers, warm guides, and memorable sunsets in Aswan.',
    tourOrCruiseName: 'Giza & Luxor Express',
    featured: false,
    createdAt: '2026-10-02T10:00:00.000Z',
  },
];

const INITIAL_SUMMARY: ReviewsSummary = {
  averageRating: 4.5,
  totalCount: 2,
  ratingBreakdown: { 5: 1, 4: 1, 3: 0, 2: 0, 1: 0 },
};

function renderReviewsPage() {
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <ReviewsPage />
      </LanguageProvider>
    </MemoryRouter>
  );
}

describe('ReviewsPage (/reviews)', () => {
  beforeEach(() => {
    mockFetchReviewsWithSummary.mockReset();
    mockSubmitPublicReview.mockReset();
    mockFetchReviewsWithSummary.mockResolvedValue({
      reviews: INITIAL_REVIEWS,
      summary: INITIAL_SUMMARY,
    });
  });

  it('renders aggregate rating summary and fetched guest reviews', async () => {
    renderReviewsPage();

    expect(await screen.findByText('Claire Bennett')).toBeInTheDocument();
    expect(screen.getByText('Marco Rossi')).toBeInTheDocument();
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('Seamless Nile Journey')).toBeInTheDocument();
  });

  it('supports interactive star picker and shows client-side validation errors on empty submit', async () => {
    renderReviewsPage();
    await screen.findByText('Claire Bennett');

    const fourStarRadio = screen.getByRole('radio', { name: /4 stars/i });
    fireEvent.click(fourStarRadio);
    expect(fourStarRadio).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(screen.getByRole('button', { name: /publish review/i }));

    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 10 characters/i)).toBeInTheDocument();
    expect(mockSubmitPublicReview).not.toHaveBeenCalled();
  });

  it('submits a valid review, prepends it immediately, and never exposes email in the DOM', async () => {
    const createdReview: Review = {
      id: 'rev-new-99',
      author: 'Layla Hassan',
      rating: 5,
      date: 'December 2026',
      location: 'Cairo, Egypt',
      title: 'Truly Extraordinary Hospitality',
      text: 'From Giza at sunrise to our boutique Dahabiya sail, every detail was curated with care.',
      tourOrCruiseName: 'Dahabiya Cleopatra',
      featured: false,
      createdAt: '2026-12-19T14:00:00.000Z',
    };

    mockSubmitPublicReview.mockResolvedValueOnce({
      review: createdReview,
      approved: true,
      message: 'Thank you for sharing your review! It is now live.',
    });

    renderReviewsPage();
    await screen.findByText('Claire Bennett');

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Layla Hassan' },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'layla.private@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/country \/ city/i), {
      target: { value: 'Cairo, Egypt' },
    });
    fireEvent.change(screen.getByLabelText(/trip experienced/i), {
      target: { value: 'Dahabiya Cleopatra' },
    });
    fireEvent.change(screen.getByLabelText(/review headline/i), {
      target: { value: 'Truly Extraordinary Hospitality' },
    });
    fireEvent.change(screen.getByLabelText(/your review/i), {
      target: {
        value: 'From Giza at sunrise to our boutique Dahabiya sail, every detail was curated with care.',
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /publish review/i }));

    await waitFor(() => {
      expect(mockSubmitPublicReview).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Layla Hassan',
          email: 'layla.private@example.com',
          rating: 5,
          country: 'Cairo, Egypt',
          tripName: 'Dahabiya Cleopatra',
          title: 'Truly Extraordinary Hospitality',
        })
      );
    });

    // Newly submitted review appears immediately in the feed
    expect(await screen.findByText('Layla Hassan')).toBeInTheDocument();
    expect(screen.getByText('Truly Extraordinary Hospitality')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Private email must NEVER appear in the rendered DOM
    expect(document.body.textContent).not.toContain('layla.private@example.com');
  });
});
