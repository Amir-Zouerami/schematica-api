import type { ApiResponseExampleState } from './api-response-example-state.interface';

/**
 * Response content entry for one media type. Multiple named examples belong here, under a single
 * status code, which prevents the old one-record-per-status-code bug.
 */
export interface ApiResponseMediaTypeState {
	readonly mediaType: string;
	readonly hasSchema: boolean;
	readonly examples: readonly ApiResponseExampleState[];
}
