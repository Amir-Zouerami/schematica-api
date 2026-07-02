import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

/**
 * Validation command for an already parsed OpenAPI object. Saved project documents use this path so
 * the editor can refresh validation state without reparsing uploaded text or mutating project data.
 */
export interface ValidateOpenApiDocumentCommand {
	readonly document: OpenApiJsonObject;
	readonly lintPolicy?: OpenApiLintPolicy;
}
