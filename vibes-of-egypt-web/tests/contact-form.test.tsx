import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '../src/api/client';
import { LanguageProvider } from '../src/context/LanguageContext';

const mockSubmitContactInquiry = vi.fn();

vi.mock('../src/services/inquiriesService', () => ({
  submitContactInquiry: (...args: unknown[]) => mockSubmitContactInquiry(...args),
}));

import ContactPage from '../src/pages/ContactPage';

function renderContactPage() {
  return render(
    <MemoryRouter>
      <LanguageProvider>
        <ContactPage />
      </LanguageProvider>
    </MemoryRouter>
  );
}

describe('ContactPage Form Validation & API Error Handling', () => {
  beforeEach(() => {
    mockSubmitContactInquiry.mockReset();
  });

  it('shows client-side validation errors when submitting empty form', async () => {
    renderContactPage();

    const submitBtn = screen.getByRole('button', { name: /send/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 10 characters/i)).toBeInTheDocument();
    expect(mockSubmitContactInquiry).not.toHaveBeenCalled();
  });

  it('displays 429 rate-limit message from ApiClientError', async () => {
    mockSubmitContactInquiry.mockRejectedValueOnce(
      new ApiClientError('Too many requests. Please try again in 5 minute(s).', 429, 'TOO_MANY_REQUESTS')
    );

    renderContactPage();

    fireEvent.change(screen.getByPlaceholderText(/Lord Harrington/i), {
      target: { value: 'Layla Hassan' },
    });
    fireEvent.change(screen.getByPlaceholderText(/harrington@example.com/i), {
      target: { value: 'layla@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/How may we assist/i), {
      target: { value: 'Looking for a 7-day private Nile cruise in November.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    await waitFor(() => {
      expect(screen.getByText(/too many requests/i)).toBeInTheDocument();
    });
  });

  it('submits valid inquiry and shows confirmation state', async () => {
    mockSubmitContactInquiry.mockResolvedValueOnce({ id: 'inq-1', mode: 'production' });

    renderContactPage();

    fireEvent.change(screen.getByPlaceholderText(/Lord Harrington/i), {
      target: { value: 'Layla Hassan' },
    });
    fireEvent.change(screen.getByPlaceholderText(/harrington@example.com/i), {
      target: { value: 'layla@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/How may we assist/i), {
      target: { value: 'Looking for a 7-day private Nile cruise in November.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    await waitFor(() => {
      expect(mockSubmitContactInquiry).toHaveBeenCalledTimes(1);
    });
    expect(mockSubmitContactInquiry).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: 'Layla Hassan',
        email: 'layla@example.com',
        inquiryType: 'general',
      })
    );
  });
});
