import { describe, expect, it } from 'vitest';

import type { ExportProjectApiDocumentResult } from '@/modules/exports/application/types/export-project-api-document.result';

import { toExportJobSummary } from '@/modules/exports/application/support/export-job-summary.mapper';
import { ExportJob } from '@/modules/exports/domain/export-job.entity';
import { toExportArtifactResponseDto } from '@/modules/exports/presentation/mappers/export-job-response.mapper';
import { toExportApiDocumentResponseDto } from '@/modules/exports/presentation/mappers/export-response.mapper';
import { createEntityId } from '@/shared/domain/entity-id';

/** Export HTTP mappers expose source-document revision metadata needed by frontend cache safety. */
describe('export HTTP contract mappers', () => {
	it('returns source document revision metadata for immediate export responses', () => {
		const response = toExportApiDocumentResponseDto(createExportResult());

		expect(response.metadata.sourceDocumentRevision).toBe(12);
		expect(response.metadata.sourceDocumentEtag).toBe('W/"api-document-revision-12"');
	});

	it('returns source document revision metadata in export history artifact downloads', () => {
		const projectId = createEntityId();
		const actorUserId = createEntityId();
		const exportJob = ExportJob.create({
			projectId,
			actorUserId,
			createdAt: new Date('2026-06-30T12:00:00.000Z'),
			artifact: createExportResult(),
		});
		const response = toExportArtifactResponseDto({
			job: toExportJobSummary(exportJob),
			artifact: exportJob.artifact,
		});

		expect(response.metadata.sourceDocumentRevision).toBe(12);
		expect(response.metadata.sourceDocumentEtag).toBe('W/"api-document-revision-12"');
		expect(response.job.sourceDocumentRevision).toBe(12);
		expect(response.job.sourceDocumentEtag).toBe('W/"api-document-revision-12"');
	});
});

function createExportResult(): ExportProjectApiDocumentResult {
	return {
		exportJobId: createEntityId(),
		createdAt: '2026-06-30T12:00:00.000Z',
		format: 'openapi-json',
		fileName: 'contract.openapi.json',
		contentType: 'application/json',
		content: '{"openapi":"3.1.0"}',
		warnings: [],
		metadata: {
			title: 'Contract API',
			version: '1.0.0',
			operationCount: 1,
			generatedAt: '2026-06-30T12:00:00.000Z',
			sourceDocumentRevision: 12,
			sourceDocumentEtag: 'W/"api-document-revision-12"',
		},
	};
}
