import type { ApiOperationState } from '@/modules/api-operations/domain/types/api-operation-state.interface';

/**
 * Single-operation read result includes revision so a detail editor can save with If-Match without an
 * extra document fetch.
 */
export interface ApiOperationDetailResult {
	readonly operation: ApiOperationState;
	readonly revision: number;
}
