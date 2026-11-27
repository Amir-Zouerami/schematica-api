import type { ExportProjectApiDocumentResult } from '@/modules/exports/application/types/export-project-api-document.result';

import type { ExportApiDocumentResponseDto } from '../dto/export-api-document-response.dto';

/**
 * Maps application export artifacts into HTTP DTOs without mutating generated file content. Keeping
 * this adapter isolated lets CLI or binary commands reuse the same use-case later.
 */
export function toExportApiDocumentResponseDto(
	result: ExportProjectApiDocumentResult,
): ExportApiDocumentResponseDto {
	return {
		exportJobId: result.exportJobId,
		createdAt: result.createdAt,
		format: result.format,
		fileName: result.fileName,
		contentType: result.contentType,
		content: result.content,
		warnings: result.warnings,
		metadata: result.metadata,
	};
}
