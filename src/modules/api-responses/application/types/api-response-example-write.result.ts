import type { ApiResponseExampleState } from '@/modules/api-responses/domain/types/api-response-example-state.interface';

/** Result returned after creating or replacing a named response example. */
export interface ApiResponseExampleWriteResult {
	readonly example: ApiResponseExampleState;
	readonly revision: number;
}
