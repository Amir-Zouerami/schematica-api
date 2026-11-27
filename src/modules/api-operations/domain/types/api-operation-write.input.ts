import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiOperationMethod } from './api-operation-method.type';

/**
 * Normalized operation write input consumed by the OpenAPI document editor. It supports both simple
 * form-based editing and advanced raw-operation replacement while keeping the controller free of
 * OpenAPI JSON mutation rules.
 */
export interface ApiOperationWriteInput {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly operationId?: string | null;
	readonly summary?: string | null;
	readonly description?: string | null;
	readonly tags?: readonly string[] | null;
	readonly deprecated?: boolean | null;
	readonly externalDocs?: OpenApiJsonObject | null;
	readonly security?: readonly OpenApiJsonObject[] | null;
	readonly servers?: readonly OpenApiJsonObject[] | null;
	readonly rawOperation?: OpenApiJsonObject;
}

/**
 * Patch input for an existing operation. Undefined means keep the current value; null clears optional
 * scalar fields so the editor can remove stale descriptions and summaries intentionally.
 */
export interface ApiOperationPatchInput {
	readonly operationId?: string | null;
	readonly summary?: string | null;
	readonly description?: string | null;
	readonly tags?: readonly string[] | null;
	readonly deprecated?: boolean | null;
	readonly externalDocs?: OpenApiJsonObject | null;
	readonly security?: readonly OpenApiJsonObject[] | null;
	readonly servers?: readonly OpenApiJsonObject[] | null;
	readonly rawOperation?: OpenApiJsonObject;
}
