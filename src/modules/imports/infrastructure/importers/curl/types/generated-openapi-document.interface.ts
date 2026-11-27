import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { CurlParseWarning } from './curl-command-state.interface';

/**
 * Result of converting one cURL request to an OpenAPI document. Warnings are kept separate so the
 * import preview can surface lossy or unsupported cURL details without blocking the import.
 */
export interface GeneratedOpenApiDocument {
	readonly document: OpenApiJsonObject;
	readonly warnings: readonly CurlParseWarning[];
}
