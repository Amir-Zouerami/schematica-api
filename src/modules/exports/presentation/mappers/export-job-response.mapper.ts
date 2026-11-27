import type { ExportArtifactDownloadResult } from '@/modules/exports/application/types/export-artifact-download.result';
import type { ExportJobSummary } from '@/modules/exports/application/types/export-job-summary.interface';
import type { ListExportsResult } from '@/modules/exports/application/types/list-exports.result';

import type { ExportArtifactResponseDto } from '../dto/export-artifact-response.dto';
import type { ExportJobSummaryDto } from '../dto/export-job-summary.dto';
import type { ExportListResponseDto } from '../dto/export-list-response.dto';

export function toExportListResponseDto(result: ListExportsResult): ExportListResponseDto {
	return { exports: result.exports.map(toExportJobSummaryDto) };
}

export function toExportArtifactResponseDto(
	result: ExportArtifactDownloadResult,
): ExportArtifactResponseDto {
	return {
		job: toExportJobSummaryDto(result.job),
		exportJobId: result.job.id,
		createdAt: result.job.createdAt,
		format: result.artifact.format,
		fileName: result.artifact.fileName,
		contentType: result.artifact.contentType,
		content: result.artifact.content,
		warnings: result.artifact.warnings,
		metadata: result.artifact.metadata,
	};
}

function toExportJobSummaryDto(summary: ExportJobSummary): ExportJobSummaryDto {
	return {
		id: summary.id,
		projectId: summary.projectId,
		actorUserId: summary.actorUserId,
		status: summary.status,
		format: summary.format,
		fileName: summary.fileName,
		contentType: summary.contentType,
		warningCount: summary.warningCount,
		operationCount: summary.operationCount,
		generatedAt: summary.generatedAt,
		sourceDocumentRevision: summary.sourceDocumentRevision,
		sourceDocumentEtag: summary.sourceDocumentEtag,
		createdAt: summary.createdAt,
	};
}
