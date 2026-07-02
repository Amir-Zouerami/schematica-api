import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Response write input. Field-level edits cover common forms while rawResponse lets advanced editors
 * preserve headers, links, vendor extensions, and version-specific OpenAPI response fields.
 */
export interface ApiResponseWriteInput {
	readonly statusCode: string;
	readonly description?: string;
	readonly rawResponse?: OpenApiJsonObject;
}

/** Partial response update. Undefined keeps existing values; null/empty description normalizes safely. */
export interface ApiResponsePatchInput {
	readonly description?: string | null;
	readonly rawResponse?: OpenApiJsonObject;
}
