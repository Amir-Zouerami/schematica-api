/**
 * Severity used by Schematica's import pipeline. Errors block application; warnings can be surfaced
 * in preview while still allowing users to import imperfect but structurally valid specifications.
 */
export type OpenApiValidationSeverity = 'error' | 'warning';

export interface OpenApiValidationIssue {
	readonly severity: OpenApiValidationSeverity;
	readonly code: string;
	readonly message: string;
	readonly path: string;
}

export interface OpenApiValidationReport {
	readonly valid: boolean;
	readonly issues: readonly OpenApiValidationIssue[];
}
