import type { ApiRequestExampleState } from '@/modules/api-requests/domain/types/api-request-example-state.interface';

/** Result returned after creating or replacing a named requestBody example. */
export interface ApiRequestExampleWriteResult {
	readonly example: ApiRequestExampleState;
	readonly revision: number;
}
