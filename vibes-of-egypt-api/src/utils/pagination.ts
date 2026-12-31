export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  pagination?: PaginationMeta;
}

/**
 * Applies optional, backward-compatible pagination to a list response.
 * When neither `page` nor `limit` is provided, returns the full list and omits
 * `pagination` so existing API consumers remain 100% unchanged.
 */
export function applyOptionalPagination<T>(
  items: T[],
  query?: PaginationQuery
): PaginatedResult<T> {
  const total = items.length;
  if (query?.page === undefined && query?.limit === undefined) {
    return { data: items, total };
  }

  const limit = Math.min(100, Math.max(1, query.limit ?? 20));
  const page = Math.max(1, query.page ?? 1);
  const start = (page - 1) * limit;
  const data = items.slice(start, start + limit);
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    data,
    total,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  };
}
