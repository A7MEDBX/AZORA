import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { AdminStatus } from '@/types/admin';
import { optimizeAdminThumbUrl } from '@/utils/imageThumb';
import { TablePagination } from './TablePagination';

const PAGE_SIZE = 25;

export interface CatalogListItem {
  id: string;
  title: string;
  subtitle?: string;
  slug: string;
  image?: string;
  meta?: string;
  status: AdminStatus;
}

interface CatalogListViewProps {
  heading: string;
  subtitle: string;
  createPath: string;
  createLabel: string;
  editBasePath: string;
  items: CatalogListItem[];
  isLoading: boolean;
  onToggleStatus: (item: CatalogListItem) => Promise<void>;
  onDelete: (item: CatalogListItem) => Promise<void>;
}

const STATUS_TABS: ('all' | AdminStatus)[] = ['all', 'published', 'draft', 'archived'];

export const CatalogListView: React.FC<CatalogListViewProps> = ({
  heading,
  subtitle,
  createPath,
  createLabel,
  editBasePath,
  items,
  isLoading,
  onToggleStatus,
  onDelete,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | AdminStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<CatalogListItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, searchTerm]);

  useEffect(() => {
    if (!confirmDelete) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmDelete(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [confirmDelete]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        (item.subtitle ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, statusFilter, searchTerm]);

  const visibleItems = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const handleToggle = async (item: CatalogListItem) => {
    setBusyId(item.id);
    setActionError(null);
    try {
      await onToggleStatus(item);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : `Failed to update status for "${item.title}".`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    setDeleteError(null);
    try {
      await onDelete(confirmDelete);
      setConfirmDelete(null);
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete item.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{heading}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <Link to={createPath} className="btn btn-primary">
          <Plus size={16} />
          {createLabel}
        </Link>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`tab-btn${statusFilter === tab ? ' active' : ''}`}
                onClick={() => setStatusFilter(tab)}
              >
                {tab === 'all' ? `All (${items.length})` : tab}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: 240 }}>
            <Search
              size={15}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '2rem', paddingRight: searchTerm ? '2rem' : undefined }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by title or slug..."
              aria-label="Filter items by title or slug"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search filter"
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 24,
                  height: 24,
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {actionError && (
          <div role="alert" className="alert alert-danger" style={{ margin: '0 1.2rem 1rem' }}>
            {actionError}
          </div>
        )}

        <div className="table-wrap">
          {isLoading ? (
            <div aria-busy="true" aria-label="Loading records">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="skeleton-table-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div className="skeleton-bar" style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0 }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="skeleton-bar" style={{ width: '72%', height: 14 }} />
                      <div className="skeleton-bar" style={{ width: '48%', height: 11 }} />
                    </div>
                  </div>
                  <div className="skeleton-bar" style={{ width: '75%', height: 13 }} />
                  <div className="skeleton-bar" style={{ width: '65%', height: 13 }} />
                  <div className="skeleton-bar" style={{ width: 72, height: 24, borderRadius: 999 }} />
                  <div className="skeleton-bar" style={{ width: '90%', height: 28, marginLeft: 'auto' }} />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No records match the current filter.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Slug</th>
                  <th>Details</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {item.image && (
                          <img
                            src={optimizeAdminThumbUrl(item.image, 96, 96)}
                            alt={item.title}
                            width={44}
                            height={44}
                            className="table-thumb"
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                        <div>
                          <div style={{ fontWeight: 600 }}>{item.title}</div>
                          {item.subtitle && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <code style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {item.slug}
                      </code>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                      {item.meta || '—'}
                    </td>
                    <td>
                      <span className={`badge badge-${item.status}`}>{item.status}</span>
                    </td>
                    <td>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'flex-end',
                          gap: '0.4rem',
                        }}
                      >
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyId === item.id}
                          onClick={() => handleToggle(item)}
                        >
                          {item.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <Link
                          to={`${editBasePath}/${item.id}/edit`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Pencil size={13} />
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--danger)' }}
                          disabled={busyId === item.id}
                          onClick={() => {
                            setDeleteError(null);
                            setConfirmDelete(item);
                          }}
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!isLoading && (
          <TablePagination
            page={page}
            pageSize={PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
        )}
      </div>

      {confirmDelete && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="catalog-delete-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="modal-card">
            <h3 id="catalog-delete-title" style={{ margin: '0 0 0.5rem', fontSize: '1.1rem' }}>
              Confirm Deletion
            </h3>
            <p style={{ margin: '0 0 1rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              Are you sure you want to permanently delete <strong>{confirmDelete.title}</strong>?
              This action cannot be undone.
            </p>
            {deleteError && <div className="alert alert-danger">{deleteError}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={busyId === confirmDelete.id}
                onClick={handleConfirmDelete}
              >
                {busyId === confirmDelete.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
