import type { ApiRequestState } from '@/modules/api-requests/domain/types/api-request-state.interface';

/** Request-side operation read result with the active document revision. */
export interface ApiRequestResult {
	readonly request: ApiRequestState;
	readonly revision: number;
}
