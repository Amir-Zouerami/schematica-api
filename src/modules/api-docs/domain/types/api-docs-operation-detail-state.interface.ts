import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiDocsMethod } from './api-docs-method.type';

/** Parameter entry displayed by the operation detail viewer. */
export interface ApiDocsParameterState {
	readonly name: string;
	readonly location: string;
	readonly required: boolean;
	readonly description: string | null;
	readonly schema: OpenApiJsonObject | null;
}

/** Request body summary displayed by the operation detail viewer. */
export interface ApiDocsRequestBodyState {
	readonly required: boolean;
	readonly description: string | null;
	readonly mediaTypes: readonly string[];
	readonly rawRequestBody: OpenApiJsonObject;
}

/** Response summary displayed by the operation detail viewer. */
export interface ApiDocsResponseState {
	readonly statusCode: string;
	readonly description: string | null;
	readonly mediaTypes: readonly string[];
	readonly headerNames: readonly string[];
	readonly linkNames: readonly string[];
	readonly exampleNames: readonly string[];
	readonly rawResponse: OpenApiJsonObject;
}

/** Full operation read model for the docs viewer. */
export interface ApiDocsOperationDetailState {
	readonly path: string;
	readonly method: ApiDocsMethod;
	readonly operationId: string | null;
	readonly summary: string | null;
	readonly description: string | null;
	readonly tags: readonly string[];
	readonly deprecated: boolean;
	readonly parameters: readonly ApiDocsParameterState[];
	readonly requestBody: ApiDocsRequestBodyState | null;
	readonly callbackNames: readonly string[];
	readonly responses: readonly ApiDocsResponseState[];
	readonly security: readonly OpenApiJsonObject[];
	readonly servers: readonly OpenApiJsonObject[];
	readonly rawOperation: OpenApiJsonObject;
}
