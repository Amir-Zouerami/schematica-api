import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Flattened OpenAPI operation used by collection exporters. Exporters should not repeatedly walk
 * raw OpenAPI paths differently, otherwise request generation drifts between formats.
 */
export interface OpenApiOperationEntry {
	readonly method: string;
	readonly path: string;
	readonly pathItem: OpenApiJsonObject;
	readonly operation: OpenApiJsonObject;
}
