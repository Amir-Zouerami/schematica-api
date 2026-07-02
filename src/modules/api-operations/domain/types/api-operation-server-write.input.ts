import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Input for creating or replacing one operation-level OpenAPI Server Object. */
export interface ApiOperationServerWriteInput {
	readonly url: string;
	readonly description?: string | null;
	readonly variables?: OpenApiJsonObject | null;
	readonly rawServer?: OpenApiJsonObject;
}
