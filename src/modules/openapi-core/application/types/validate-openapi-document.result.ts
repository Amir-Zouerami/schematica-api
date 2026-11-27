import type { OpenApiLintPolicy } from '@/modules/openapi-core/domain/types/openapi-lint-policy.type';

import type { OpenApiValidationIssue } from './openapi-validation-report.interface';

export interface OpenApiValidationIssueGroup {
	readonly structural: readonly OpenApiValidationIssue[];
	readonly lintWarnings: readonly OpenApiValidationIssue[];
	readonly lintBlocking: readonly OpenApiValidationIssue[];
}

/**
 * Validation report shaped for editor panels. It separates structural safety from lint policy so the
 * UI can explain why a document can still be edited while style issues remain unresolved.
 */
export interface ValidateOpenApiDocumentResult {
	readonly valid: boolean;
	readonly lintPolicy: OpenApiLintPolicy;
	readonly issueCounts: {
		readonly structuralErrors: number;
		readonly structuralWarnings: number;
		readonly lintWarnings: number;
		readonly lintBlocking: number;
	};
	readonly issues: OpenApiValidationIssueGroup;
}
