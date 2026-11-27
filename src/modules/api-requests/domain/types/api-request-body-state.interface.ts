import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiRequestContentState } from './api-request-content-state.interface';

/** Request body state projected from an OpenAPI operation. */
export interface ApiRequestBodyState {
	readonly required: boolean;
	readonly description: string | null;
	readonly contentMediaTypes: readonly string[];
	readonly content: readonly ApiRequestContentState[];
	readonly rawRequestBody: OpenApiJsonObject;
}
