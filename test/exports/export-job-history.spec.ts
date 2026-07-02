import { describe, expect, it } from 'vitest';

import { toExportJobSummary } from '@/modules/exports/application/support/export-job-summary.mapper';
import { ExportJob } from '@/modules/exports/domain/export-job.entity';
import { createEntityId } from '@/shared/domain/entity-id';

/** Export jobs keep generated artifact history stable for frontend download lists and binary users. */
describe('ExportJob', () => {
	it('preserves generated artifact metadata and Persian file names in compact summaries', () => {
		const projectId = createEntityId();
		const actorUserId = createEntityId();
		const exportJob = ExportJob.create({
			projectId,
			actorUserId,
			createdAt: new Date('2026-06-26T12:00:00.000Z'),
			artifact: {
				format: 'openapi-json',
				fileName: 'مستندات-api.json',
				contentType: 'application/json',
				content: '{"openapi":"3.1.0"}',
				warnings: [{ code: 'EXPORT_NOTE', message: 'نمونه‌ها حفظ شدند.' }],
				metadata: {
					title: 'API فارسی',
					version: '1.0.0',
					operationCount: 3,
					generatedAt: '2026-06-26T12:00:00.000Z',
					sourceDocumentRevision: 7,
					sourceDocumentEtag: 'W/\"api-document-revision-7\"',
				},
			},
		});

		const summary = toExportJobSummary(exportJob);

		expect(summary.fileName).toBe('مستندات-api.json');
		expect(summary.warningCount).toBe(1);
		expect(summary.operationCount).toBe(3);
		expect(summary.sourceDocumentRevision).toBe(7);
		expect(summary.sourceDocumentEtag).toBe('W/\"api-document-revision-7\"');
		expect(summary.actorUserId).toBe(actorUserId);
		expect(summary.projectId).toBe(projectId);
	});
});
