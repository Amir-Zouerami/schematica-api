import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';

import type { OpenApiValidationIssue } from './openapi-validation-report.interface';

/**
 * Preview result returned before persistence. It contains normalized document metadata and warnings,
 * but no database IDs because importing and saving are separate pipeline stages.
 */
export interface ParseOpenApiDocumentResult {
	readonly document: OpenApiDocumentState;
	readonly warnings: readonly OpenApiValidationIssue[];
}
