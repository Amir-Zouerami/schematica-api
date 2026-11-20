import type {
	OpenApiIssueCategory,
	OpenApiValidationSeverity,
} from '@/modules/openapi-core/application/types/openapi-validation-report.interface';

/**
 * Rules that report genuine OpenAPI violations. Everything else the engine emits is documentation
 * style, so a rule newly added upstream defaults to never blocking an import.
 */
const specRuleCodes: ReadonlySet<string> = new Set([
	'oas3-schema',
	'path-params',
	'path-declarations-must-exist',
	'path-not-include-query',
	'operation-operationId-unique',
	'operation-parameters',
	'duplicated-entry-in-enum',
	'typed-enum',
	'invalid-ref',
	'unresolved-ref',
	'circular-ref',
]);

export function categorizeRule(code: string): OpenApiIssueCategory {
	return specRuleCodes.has(code) ? 'spec' : 'style';
}

export function severityForRule(code: string): OpenApiValidationSeverity {
	return specRuleCodes.has(code) ? 'warning' : 'info';
}
