/**
 * How serious a finding is for the person reading the report. Only the lint policy decides whether a
 * finding blocks anything; severity alone never rejects a document.
 */
export type OpenApiValidationSeverity = 'error' | 'warning' | 'info';

/**
 * What kind of problem a finding describes, which is what the lint policy keys on:
 * - `structure`: Schematica cannot load or edit the document. Always blocking.
 * - `spec`: a real OpenAPI violation the document can still be worked with. Blocking only in strict.
 * - `style`: documentation quality advice. Never blocking.
 */
export type OpenApiIssueCategory = 'structure' | 'spec' | 'style';

export interface OpenApiValidationIssue {
	readonly severity: OpenApiValidationSeverity;
	readonly category: OpenApiIssueCategory;
	readonly code: string;
	readonly message: string;
	readonly path: string;
}

export interface OpenApiValidationReport {
	readonly valid: boolean;
	readonly issues: readonly OpenApiValidationIssue[];
}
