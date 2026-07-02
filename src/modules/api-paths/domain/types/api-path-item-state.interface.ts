import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Editor-facing path item read model for path-level OpenAPI fields shared by operations. */
export interface ApiPathItemState {
	readonly path: string;
	readonly summary: string | null;
	readonly description: string | null;
	readonly operationMethods: readonly string[];
	readonly parameterCount: number;
	readonly serverCount: number;
	readonly parameters: readonly OpenApiJsonObject[];
	readonly servers: readonly OpenApiJsonObject[];
	readonly rawPathItem: OpenApiJsonObject;
}
