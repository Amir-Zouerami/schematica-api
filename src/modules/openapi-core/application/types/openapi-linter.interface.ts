import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';
import type { OpenApiValidationIssue } from './openapi-validation-report.interface';

/**
 * Style linter port for OpenAPI documents. It is intentionally separate from structural validation
 * because Schematica must import real-world OpenAPI files that may violate documentation style rules
 * while still being valid enough for editing and export round-trips.
 */
export interface OpenApiLinter {
	lint(document: OpenApiJsonObject): readonly OpenApiValidationIssue[];
}
