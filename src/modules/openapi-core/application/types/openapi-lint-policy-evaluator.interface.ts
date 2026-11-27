import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

import type { OpenApiValidationIssue } from './openapi-validation-report.interface';

export interface OpenApiLintPolicyEvaluationInput {
	readonly issues: readonly OpenApiValidationIssue[];
	readonly policy?: OpenApiLintPolicy;
}

export interface OpenApiLintPolicyResult {
	readonly warnings: readonly OpenApiValidationIssue[];
	readonly blockingIssues: readonly OpenApiValidationIssue[];
}

/**
 * Converts linter findings into either warnings or blocking issues according to runtime or project
 * policy. The import pipeline uses this boundary so strictness can change without importer logic.
 */
export interface OpenApiLintPolicyEvaluator {
	evaluate(input: OpenApiLintPolicyEvaluationInput): OpenApiLintPolicyResult;
}
