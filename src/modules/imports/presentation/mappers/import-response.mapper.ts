import type { ApplyImportResult } from '@/modules/imports/application/types/apply-import.result';
import type { ImportPreviewResult } from '@/modules/imports/application/types/import-preview.result';
import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApplyImportResponseDto } from '../dto/apply-import-response.dto';
import type { ImportDocumentSummaryDto } from '../dto/import-document-summary.dto';
import type { ImportPreviewResponseDto } from '../dto/import-preview-response.dto';

import { toOpenApiImportDiffDto } from './import-diff.mapper';

/**
 * Builds a compact document summary for preview/apply responses. The full OpenAPI JSON remains
 * available where needed, but most UI surfaces should start from this stable metadata shape.
 */
export function toImportDocumentSummaryDto(
	document: OpenApiDocumentState,
): ImportDocumentSummaryDto {
	return {
		title: document.title,
		version: document.version,
		openapiVersion: document.openapiVersion,
		pathCount: document.pathCount,
		operationCount: document.operationCount,
	};
}

export function toImportPreviewResponseDto(result: ImportPreviewResult): ImportPreviewResponseDto {
	return {
		importJobId: result.importJobId,
		projectId: result.projectId,
		sourceFormat: result.sourceFormat,
		summary: toImportDocumentSummaryDto(result.document),
		normalizedDocument: result.document.document as Record<string, unknown>,
		warnings: result.warnings,
		diff: toOpenApiImportDiffDto(result.diff),
		environments: result.environments.map((environment) => ({ ...environment })),
	};
}

export function toApplyImportResponseDto(result: ApplyImportResult): ApplyImportResponseDto {
	return {
		projectId: result.projectId,
		importJobId: result.importJobId,
		importedAt: result.importedAt,
		mode: result.mode,
		deleteMissing: result.deleteMissing,
		selection: result.selection,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		summary: toImportDocumentSummaryDto(result.document),
		diff: toOpenApiImportDiffDto(result.diff),
		environments: {
			created: [...result.environments.created],
			skipped: result.environments.skipped.map((entry) => ({ ...entry })),
		},
	};
}
