import type { ApiOperationState } from '@/modules/api-operations/domain/types/api-operation-state.interface';

/**
 * Result returned after a concurrency-safe operation mutation. The new document revision must be sent
 * back as an ETag so the editor can continue saving without refetching the whole document.
 */
export interface ApiOperationWriteResult {
	readonly operation: ApiOperationState;
	readonly revision: number;
}
