import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanTranslations,
  hasLanguageContent,
  LanguageTabs,
  resolvePrimaryList,
  resolvePrimaryText,
  resolveSafeSlug,
} from '../src/components/LanguageTabs';
import {
  formatRelativeTime,
  NotificationsProvider,
  useNotifications,
} from '../src/context/NotificationsContext';

const mockGet = vi.fn();
const mockPatch = vi.fn();

vi.mock('../src/api/adminClient', () => ({
  adminClient: {
    get: (...args: unknown[]) => mockGet(...args),
    patch: (...args: unknown[]) => mockPatch(...args),
  },
}));

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    adminUser: { id: 'admin-1', email: 'admin@vibesofegypt.com', role: 'admin' },
    isLoading: false,
  }),
}));

vi.mock('../src/context/ToastContext', () => ({
  useToast: () => ({
    showSuccess: vi.fn(),
    showError: vi.fn(),
    showNotification: vi.fn(),
  }),
}));

describe('LanguageTabs & Non-English Content Creation Helpers', () => {
  it('resolves primary text/list from Arabic or French when English is blank', () => {
    const translations = {
      ar: {
        title: 'رحلة الأقصر الخاصة',
        content: ['الفقرة الأولى', '   '],
      },
      fr: {
        title: 'Visite privée de Louxor',
      },
    };

    expect(resolvePrimaryText('', translations, 'title', 'ar')).toBe('رحلة الأقصر الخاصة');
    expect(resolvePrimaryText('', translations, 'title', 'en')).toBe('رحلة الأقصر الخاصة');
    expect(resolvePrimaryList([], translations, 'content', 'ar')).toEqual(['الفقرة الأولى']);
    expect(hasLanguageContent(translations, 'ar')).toBe(true);
    expect(hasLanguageContent(translations, 'de')).toBe(false);
  });

  it('generates valid kebab-case fallback slugs for non-Latin scripts and strips empty translations', () => {
    expect(resolveSafeSlug('', 'tour', 'أهرامات الجيزة')).toMatch(/^tour-[a-z0-9]+$/);
    expect(resolveSafeSlug('', 'tour', 'Visite de Louxor')).toBe('visite-de-louxor');
    expect(resolveSafeSlug('valid-slug', 'tour', 'Ignored')).toBe('valid-slug');

    const cleaned = cleanTranslations({
      ar: { title: '  الأقصر  ', empty: '   ', tags: ['  معبد ', ''] },
      de: { title: '   ' },
    });
    expect(cleaned).toEqual({
      ar: { title: 'الأقصر', tags: ['معبد'] },
    });
  });

  it('switches language tabs via role="tab"', () => {
    const onChange = vi.fn();
    render(<LanguageTabs activeLang="en" onChange={onChange} translations={{ ar: { title: 'مصر' } }} />);

    fireEvent.click(screen.getByRole('tab', { name: /AR/i }));
    expect(onChange).toHaveBeenCalledWith('ar');
  });
});

function NotificationsProbe() {
  const { counts, notifications, markAsRead, markAllAsRead } = useNotifications();
  return (
    <div>
      <span data-testid="total-count">{counts.total}</span>
      <span data-testid="inq-count">{counts.inquiries}</span>
      <span data-testid="plan-count">{counts.tripPlans}</span>
      <button type="button" onClick={() => notifications[0] && void markAsRead(notifications[0])}>
        Mark First Read
      </button>
      <button type="button" onClick={() => void markAllAsRead()}>
        Mark All Read
      </button>
    </div>
  );
}

describe('NotificationsContext', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPatch.mockReset();
  });

  it('formats relative timestamps cleanly', () => {
    const now = new Date().toISOString();
    expect(formatRelativeTime(now)).toBe('Just now');
    expect(formatRelativeTime('invalid-date')).toBe('Recently');
  });

  it('loads unread counts from /notifications and optimistically decrements on markAsRead and markAllAsRead', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        inquiries: [
          {
            id: 'inq-1',
            fullName: 'Omar Ali',
            message: 'Interested in Cairo tour',
            status: 'new',
            createdAt: new Date().toISOString(),
          },
        ],
        tripPlans: [
          {
            id: 'plan-1',
            fullName: 'Sofia Rossi',
            preferredDestinations: ['Luxor'],
            status: 'new',
            createdAt: new Date().toISOString(),
          },
        ],
        reviews: [],
      },
    });

    mockPatch.mockResolvedValue({ data: {} });

    render(
      <MemoryRouter>
        <NotificationsProvider>
          <NotificationsProbe />
        </NotificationsProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('total-count')).toHaveTextContent('2');
    });
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('/notifications', undefined, { bypassCache: true });
    expect(screen.getByTestId('inq-count')).toHaveTextContent('1');
    expect(screen.getByTestId('plan-count')).toHaveTextContent('1');

    fireEvent.click(screen.getByText('Mark First Read'));
    await waitFor(() => {
      expect(screen.getByTestId('total-count')).toHaveTextContent('1');
    });

    fireEvent.click(screen.getByText('Mark All Read'));
    await waitFor(() => {
      expect(screen.getByTestId('total-count')).toHaveTextContent('0');
    });
  });
});
