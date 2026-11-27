import type { ExportJob } from '@/modules/exports/domain/export-job.entity';

import type { ExportJobSummary } from '../types/export-job-summary.interface';

/** Converts durable export jobs into compact list rows without exposing artifact content. */
export function toExportJobSummary(exportJob: ExportJob): ExportJobSummary {
	const artifact = exportJob.artifact;
	return {
		id: exportJob.id,
		projectId: exportJob.projectId,
		actorUserId: exportJob.actorUserId,
		status: exportJob.status,
		format: artifact.format,
		fileName: artifact.fileName,
		contentType: artifact.contentType,
		warningCount: artifact.warnings.length,
		operationCount: artifact.metadata.operationCount,
		generatedAt: artifact.metadata.generatedAt,
		sourceDocumentRevision: artifact.metadata.sourceDocumentRevision,
		sourceDocumentEtag: artifact.metadata.sourceDocumentEtag,
		createdAt: exportJob.createdAt.toISOString(),
	};
}
