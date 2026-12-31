import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { CatalogListView, type CatalogListItem } from '../src/components/CatalogListView';
import { LoginPage } from '../src/pages/LoginPage';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    adminUser: null,
    signIn: vi.fn().mockRejectedValue(new Error('Invalid credentials')),
    authError: 'Invalid email or password.',
    clearAuthError: vi.fn(),
  }),
}));

describe('Phase 5 Admin UX & Accessibility Suite', () => {
  it('renders accessible LoginPage with associated labels, alert role, and password visibility toggle', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    const passInput = screen.getByLabelText(/^Password/i);
    expect(passInput).toHaveAttribute('type', 'password');
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');

    fireEvent.click(screen.getByRole('button', { name: /Show password/i }));
    expect(passInput).toHaveAttribute('type', 'text');
  });

  it('surfaces CatalogListView status-toggle errors, clears search, and closes delete modal on Escape', async () => {
    const items: CatalogListItem[] = [
      { id: '1', title: 'Cairo & Giza', slug: 'cairo-giza', status: 'published' },
      { id: '2', title: 'Luxor', slug: 'luxor', status: 'draft' },
    ];
    const onToggleStatus = vi.fn().mockRejectedValue(new Error('Server timeout'));
    const onDelete = vi.fn().mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <CatalogListView
          heading="Destinations"
          subtitle="Manage destinations"
          createPath="/destinations/new"
          createLabel="New Destination"
          editBasePath="/destinations"
          items={items}
          isLoading={false}
          onToggleStatus={onToggleStatus}
          onDelete={onDelete}
        />
      </MemoryRouter>
    );

    // Search + Clear button
    const searchInput = screen.getByRole('searchbox', { name: /Filter items by title or slug/i });
    fireEvent.change(searchInput, { target: { value: 'Luxor' } });
    expect(screen.queryByText('Cairo & Giza')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Clear search filter/i }));
    expect(screen.getByText('Cairo & Giza')).toBeInTheDocument();

    // Status toggle error banner
    fireEvent.click(screen.getByRole('button', { name: 'Unpublish' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Server timeout');
    });

    // Delete modal closes cleanly on Escape
    fireEvent.click(screen.getByRole('button', { name: /Delete Cairo & Giza/i }));
    expect(screen.getByRole('dialog', { name: /Confirm Deletion/i })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /Confirm Deletion/i })).not.toBeInTheDocument();
  });
});
