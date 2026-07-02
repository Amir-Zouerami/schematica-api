import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Normalizers repair harmless shape differences while preserving all meaningful OpenAPI content.
 * They must never delete vendor extensions or fields simply because the editor cannot render them.
 */
export interface OpenApiNormalizer {
	normalize(document: OpenApiJsonObject): OpenApiJsonObject;
}
