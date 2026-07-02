/**
 * Pagination input shared across application use-cases. Repositories may translate it to offset,
 * cursor, or keyset pagination internally without exposing those details to controllers.
 */
export interface PaginationInput {
	readonly page: number;
	readonly pageSize: number;
}

/**
 * Page metadata returned by application queries. It is intentionally independent from any specific
 * persistence strategy.
 */
export interface PaginationMeta {
	readonly page: number;
	readonly pageSize: number;
	readonly totalItems: number;
	readonly totalPages: number;
}

export interface PaginatedResult<TItem> {
	readonly items: readonly TItem[];
	readonly meta: PaginationMeta;
}
