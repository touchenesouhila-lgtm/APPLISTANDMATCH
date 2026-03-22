// [STANDMATCH] Règle : Pagination obligatoire sur toutes les listes
// Raison : Max 50 items par page — mobile-first, optimisation réseau

export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function getPaginationParams(options: PaginationOptions): {
  skip: number;
  take: number;
  page: number;
  limit: number;
} {
  // [STANDMATCH] Règle : Pagination bornée
  // Raison : limit max à 50 pour protéger les performances
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(50, Math.max(1, options.limit || 20));
  const skip = (page - 1) * limit;

  return { skip, take: limit, page, limit };
}

export function buildPaginatedResult<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResult<T> {
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
