import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { OpenApiValidationIssue } from './openapi-validation-report.interface';

/**
 * Rule-based analysis of an OpenAPI document. It is separate from structural validation because
 * Schematica must accept real-world files that break rules while staying editable; findings are
 * classified by category so policy, not the rule engine, decides what blocks.
 */
export interface OpenApiLinter {
	lint(document: OpenApiJsonObject): Promise<readonly OpenApiValidationIssue[]>;
}
