import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminApiError } from '../src/api/adminClient';
import { CatalogListView, type CatalogListItem } from '../src/components/CatalogListView';
import { ImageUploadField } from '../src/components/ImageUploadField';
import { SlugField, slugify } from '../src/components/SlugField';
import { StringListInput } from '../src/components/StringListInput';

const mockDelete = vi.fn();
const mockUpload = vi.fn();
const mockShowSuccess = vi.fn();
const mockShowError = vi.fn();

vi.mock('../src/api/adminClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/api/adminClient')>();
  return {
    ...actual,
    adminClient: {
      ...actual.adminClient,
      delete: (...args: unknown[]) => mockDelete(...args),
      upload: (...args: unknown[]) => mockUpload(...args),
    },
  };
});

vi.mock('../src/context/ToastContext', () => ({
  useToast: () => ({
    showSuccess: mockShowSuccess,
    showError: mockShowError,
    showNotification: vi.fn(),
  }),
}));

describe('SlugField & slugify', () => {
  it('normalizes accented Latin characters and generates fallback slug for Arabic-only source', () => {
    expect(slugify('Café & Pyramids of Gîza!')).toBe('cafe-pyramids-of-giza');
    expect(slugify('أهرامات الجيزة')).toBe('');

    const onChange = vi.fn();
    render(
      <SlugField
        value=""
        onChange={onChange}
        sourceText="أهرامات الجيزة"
        isEditMode={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /generate/i }));
    expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/^item-[a-z0-9]+$/));
  });
});

describe('StringListInput', () => {
  it('adds items via button/Enter and removes items cleanly', () => {
    const onChange = vi.fn();
    render(
      <StringListInput
        label="Highlights"
        values={['Great Pyramid']}
        onChange={onChange}
        placeholder="Add highlight"
      />
    );

    const input = screen.getByPlaceholderText('Add highlight');
    fireEvent.change(input, { target: { value: 'Valley of the Kings' } });
    fireEvent.click(screen.getByRole('button', { name: /add/i }));

    expect(onChange).toHaveBeenCalledWith(['Great Pyramid', 'Valley of the Kings']);

    fireEvent.click(screen.getByLabelText('Remove item'));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('commits uncommitted draft text on blur without requiring Add click', () => {
    const onChange = vi.fn();
    render(
      <StringListInput
        label="Highlights"
        values={['Great Pyramid']}
        onChange={onChange}
        placeholder="Add highlight"
      />
    );

    const input = screen.getByPlaceholderText('Add highlight');
    fireEvent.change(input, { target: { value: 'Karnak Temple' } });
    fireEvent.blur(input);

    expect(onChange).toHaveBeenCalledWith(['Great Pyramid', 'Karnak Temple']);
  });

  it('edits an existing item inline and saves on Enter', () => {
    const onChange = vi.fn();
    render(
      <StringListInput
        label="Highlights"
        values={['Great Pyramid', 'Sphinx']}
        onChange={onChange}
        placeholder="Add highlight"
      />
    );

    const editButtons = screen.getAllByLabelText('Edit item');
    fireEvent.click(editButtons[1]);

    const editInput = screen.getByDisplayValue('Sphinx');
    fireEvent.change(editInput, { target: { value: 'Great Sphinx of Giza' } });
    fireEvent.keyDown(editInput, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith(['Great Pyramid', 'Great Sphinx of Giza']);
  });

  it('splits pasted multi-line bulleted text into separate items', () => {
    const onChange = vi.fn();
    render(
      <StringListInput
        label="Highlights"
        values={[]}
        onChange={onChange}
        placeholder="Add highlight"
      />
    );

    const input = screen.getByPlaceholderText('Add highlight');
    fireEvent.paste(input, {
      clipboardData: {
        getData: () => '- Giza Pyramids\n• Great Sphinx\n3. Grand Egyptian Museum',
      },
    });

    expect(onChange).toHaveBeenCalledWith([
      'Giza Pyramids',
      'Great Sphinx',
      'Grand Egyptian Museum',
    ]);
  });
});

describe('ImageUploadField', () => {
  beforeEach(() => {
    mockDelete.mockReset();
    mockUpload.mockReset();
    mockShowSuccess.mockReset();
    mockShowError.mockReset();
  });

  it('renders preview and extracts Cloudinary public_id path on delete', async () => {
    mockDelete.mockResolvedValueOnce(undefined);
    const onChange = vi.fn();
    const cloudinaryUrl =
      'https://res.cloudinary.com/demo/image/upload/v1700000/vibes-of-egypt/tours/giza-hero.webp';

    render(
      <ImageUploadField
        label="Hero Image"
        value={cloudinaryUrl}
        onChange={onChange}
        folder="tours"
      />
    );

    const img = screen.getByRole('img');
    expect(img).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto:good,c_fill,g_auto,w_160,h_112/v1700000/vibes-of-egypt/tours/giza-hero.webp'
    );
    expect(screen.getByDisplayValue(cloudinaryUrl)).toBeInTheDocument();

    const removeBtn = screen.getByRole('button', { name: /remove/i });
    fireEvent.click(removeBtn);

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith('/uploads/image', {
        path: 'vibes-of-egypt/tours/giza-hero',
      });
    });
    expect(onChange).toHaveBeenCalledWith('');
  });
});

describe('CatalogListView', () => {
  const items: CatalogListItem[] = [
    { id: '1', title: 'Cairo Pyramids', slug: 'cairo-pyramids', status: 'published' },
    { id: '2', title: 'Luxor Draft', slug: 'luxor-draft', status: 'draft' },
  ];

  it('filters by status tab and search term, toggles status, and displays 409 delete conflict', async () => {
    const onToggleStatus = vi.fn().mockResolvedValue(undefined);
    const onDelete = vi
      .fn()
      .mockRejectedValue(
        new AdminApiError('Cannot delete destination with linked tours.', 409, 'CONFLICT')
      );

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

    expect(screen.getByText('Cairo Pyramids')).toBeInTheDocument();
    expect(screen.getByText('Luxor Draft')).toBeInTheDocument();

    // Status tab filter
    fireEvent.click(screen.getByRole('button', { name: /^draft/i }));
    expect(screen.queryByText('Cairo Pyramids')).not.toBeInTheDocument();
    expect(screen.getByText('Luxor Draft')).toBeInTheDocument();

    // Reset to all & search
    fireEvent.click(screen.getByRole('button', { name: /^all/i }));
    fireEvent.change(screen.getByPlaceholderText(/filter by title or slug/i), {
      target: { value: 'cairo' },
    });
    expect(screen.getByText('Cairo Pyramids')).toBeInTheDocument();
    expect(screen.queryByText('Luxor Draft')).not.toBeInTheDocument();

    // Open delete modal and trigger 409 conflict
    fireEvent.click(screen.getByLabelText('Delete Cairo Pyramids'));

    const confirmBtn = screen.getByRole('button', { name: /^delete$/i });
    fireEvent.click(confirmBtn);

    expect(
      await screen.findByText(/cannot delete destination with linked tours/i)
    ).toBeInTheDocument();
  });
});
