import type { ApiDocsComponentGroupState } from './api-docs-component-state.interface';
import type { ApiDocsNavigationGroupState } from './api-docs-navigation-state.interface';
import type { ApiDocsSchemaSummaryState } from './api-docs-schema-state.interface';

/** Server entry displayed in the read-only API documentation viewer. */
export interface ApiDocsServerState {
	readonly url: string;
	readonly description: string | null;
}

/** High-level document state optimized for the public/internal docs viewer. */
export interface ApiDocsOverviewState {
	readonly title: string;
	readonly version: string;
	readonly description: string | null;
	readonly openapiVersion: string;
	readonly servers: readonly ApiDocsServerState[];
	readonly groups: readonly ApiDocsNavigationGroupState[];
	readonly schemas: readonly ApiDocsSchemaSummaryState[];
	readonly operationCount: number;
	readonly schemaCount: number;
	readonly webhookCount: number;
	readonly componentGroups: readonly ApiDocsComponentGroupState[];
	readonly componentCount: number;
}
