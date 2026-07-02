import type { ApiOperationState } from '@/modules/api-operations/domain/types/api-operation-state.interface';

/**
 * Operation list result includes the active document revision so list views can start an edit session
 * with a valid optimistic-concurrency token.
 */
export interface ApiOperationListResult {
	readonly operations: readonly ApiOperationState[];
	readonly revision: number;
}
