import type { ApiResponseMediaTypeState } from './api-response-media-type-state.interface';

/**
 * OpenAPI response entry for one operation and one status code. Status code is not unique at the
 * application example level; examples are nested below media types instead of becoming fake rows.
 */
export interface ApiOperationResponseState {
	readonly statusCode: string;
	readonly description: string;
	readonly headerNames: readonly string[];
	readonly mediaTypes: readonly ApiResponseMediaTypeState[];
}
