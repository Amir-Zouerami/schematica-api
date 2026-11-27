import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiOperationMethod } from './api-operation-method.type';

/**
 * Editor-facing operation read model extracted from the active OpenAPI document. The raw operation is
 * preserved so the UI can progressively support advanced OpenAPI fields without waiting for a new DB
 * column or endpoint shape.
 */
export interface ApiOperationState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly operationId: string | null;
	readonly summary: string | null;
	readonly description: string | null;
	readonly tags: readonly string[];
	readonly deprecated: boolean;
	readonly externalDocs: OpenApiJsonObject | null;
	readonly security: readonly OpenApiJsonObject[] | null;
	readonly servers: readonly OpenApiJsonObject[] | null;
	readonly hasRequestBody: boolean;
	readonly callbackNames: readonly string[];
	readonly responseStatusCodes: readonly string[];
	readonly rawOperation: OpenApiJsonObject;
}
