import type { ApiDocsComponentKind } from './api-docs-component-state.interface';
import type { ApiDocsMethod } from './api-docs-method.type';

/** Search result item returned by the docs viewer search endpoint. */
export interface ApiDocsSearchResultState {
	readonly kind: 'operation' | 'schema' | 'tag' | 'component' | 'webhook';
	readonly label: string;
	readonly matchedFields: readonly string[];
	readonly score: number;
	readonly path: string | null;
	readonly method: ApiDocsMethod | null;
	readonly schemaName: string | null;
	readonly componentKind: ApiDocsComponentKind | null;
	readonly componentName: string | null;
	readonly webhookName: string | null;
}

/** Ranked search results for viewer-side docs search. */
export interface ApiDocsSearchState {
	readonly query: string;
	readonly results: readonly ApiDocsSearchResultState[];
}
