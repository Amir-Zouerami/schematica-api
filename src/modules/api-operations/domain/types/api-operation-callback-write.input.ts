import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Input for creating or replacing one operation-level OpenAPI Callback Object. */
export interface ApiOperationCallbackWriteInput {
	readonly name: string;
	readonly rawCallback: OpenApiJsonObject;
}
