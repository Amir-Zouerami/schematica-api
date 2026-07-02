import type { ApiResponseDetailState } from '@/modules/api-responses/domain/types/api-response-detail-state.interface';

/** Result returned after a response mutation. */
export interface ApiResponseWriteResult {
	readonly response: ApiResponseDetailState;
	readonly revision: number;
}
