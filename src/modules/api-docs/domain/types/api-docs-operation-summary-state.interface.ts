import type { ApiDocsMethod } from './api-docs-method.type';

/** Compact operation item used in docs navigation and search results. */
export interface ApiDocsOperationSummaryState {
	readonly path: string;
	readonly method: ApiDocsMethod;
	readonly operationId: string | null;
	readonly summary: string | null;
	readonly description: string | null;
	readonly tags: readonly string[];
	readonly deprecated: boolean;
}
