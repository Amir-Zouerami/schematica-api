import type { ApiOperationResponseGroupState } from '@/modules/api-documents/domain/types/api-operation-response-group-state.interface';

export interface ListApiOperationResponsesResult {
	readonly operations: readonly ApiOperationResponseGroupState[];
}
