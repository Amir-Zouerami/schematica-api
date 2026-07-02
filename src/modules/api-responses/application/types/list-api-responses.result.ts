import type { ApiResponseDetailState } from '@/modules/api-responses/domain/types/api-response-detail-state.interface';

/** Response list plus document revision for follow-up optimistic writes. */
export interface ListApiResponsesResult {
	readonly responses: readonly ApiResponseDetailState[];
	readonly revision: number;
}
