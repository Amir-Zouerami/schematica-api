import type { GetApiDocumentValidationResult } from '@/modules/api-documents/application/types/get-api-document-validation.result';
import type { ApiOperationResponseGroupState } from '@/modules/api-documents/domain/types/api-operation-response-group-state.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiDocumentSummaryResponseDto } from '../dto/api-document-summary-response.dto';
import type { ApiDocumentValidationResponseDto } from '../dto/api-document-validation-response.dto';
import type { ApiOperationResponsesResponseDto } from '../dto/api-operation-responses-response.dto';

/**
 * Maps application read models to transport DTOs without leaking DTO classes into use-cases.
 */
export function toApiDocumentSummaryResponseDto(
	document: CurrentApiDocumentState,
): ApiDocumentSummaryResponseDto {
	return {
		projectId: document.projectId,
		sourceImportJobId: document.sourceImportJobId,
		revision: document.revision,
		etag: formatApiDocumentEtag(document.revision),
		title: document.document.title,
		version: document.document.version,
		openapiVersion: document.document.openapiVersion,
		pathCount: document.document.pathCount,
		schemaCount: document.document.schemaCount,
		importedAt: document.importedAt.toISOString(),
		updatedAt: document.updatedAt.toISOString(),
		rawDocument: document.document.document,
	};
}

export function toApiOperationResponsesResponseDto(
	operations: readonly ApiOperationResponseGroupState[],
): ApiOperationResponsesResponseDto {
	return { operations };
}

export function toApiDocumentValidationResponseDto(
	result: GetApiDocumentValidationResult,
): ApiDocumentValidationResponseDto {
	return {
		projectId: result.projectId,
		revision: result.revision,
		title: result.title,
		validatedAt: result.validatedAt,
		report: {
			valid: result.report.valid,
			lintPolicy: result.report.lintPolicy,
			issueCounts: result.report.issueCounts,
			issues: {
				structural: [...result.report.issues.structural],
				lintWarnings: [...result.report.issues.lintWarnings],
				lintBlocking: [...result.report.issues.lintBlocking],
			},
		},
	};
}
