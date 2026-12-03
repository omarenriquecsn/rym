/**
 * Filtros genéricos para listados (querystring).
 * Todos opcionales; se combinan con AND.
 */
export interface ProductListFilter {
  search?: string;
  category?: string;
  stockMin?: number;
  stockMax?: number;
  vehicleBrand?: string;
}

export interface PaginationQuery {
  page?: number;
  pageSize?: number;
}

export interface ListProductsQuery extends ProductListFilter, PaginationQuery {}
