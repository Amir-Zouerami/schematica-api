import type { ApiRequestState } from '@/modules/api-requests/domain/types/api-request-state.interface';

/** Request-side write result. The revision is returned as the next ETag token. */
export interface ApiRequestWriteResult {
	readonly request: ApiRequestState;
	readonly revision: number;
}
