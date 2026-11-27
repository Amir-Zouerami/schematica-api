import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiResponseContentState } from './api-response-content-state.interface';

/**
 * Editor-facing response read model. One status code belongs to one operation and may contain many
 * media types and named examples under the OpenAPI response object.
 */
export interface ApiResponseDetailState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
	readonly description: string;
	readonly headerNames: readonly string[];
	readonly linkNames: readonly string[];
	readonly mediaTypes: readonly string[];
	readonly content: readonly ApiResponseContentState[];
	readonly exampleCount: number;
	readonly rawResponse: OpenApiJsonObject;
}
