import type { ApiDocsOperationSummaryState } from './api-docs-operation-summary-state.interface';

/** Operation group shown in the generated API docs navigation. */
export interface ApiDocsNavigationGroupState {
	readonly name: string;
	readonly description: string | null;
	readonly operations: readonly ApiDocsOperationSummaryState[];
}

/** Navigation read model grouped by OpenAPI tags while preserving untagged operations. */
export interface ApiDocsNavigationState {
	readonly groups: readonly ApiDocsNavigationGroupState[];
	readonly operationCount: number;
}
