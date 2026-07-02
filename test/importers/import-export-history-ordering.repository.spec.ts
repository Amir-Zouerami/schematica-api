import { describe, expect, it } from 'vitest';

import type { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import type { JsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import { toExportJobSummary } from '@/modules/exports/application/support/export-job-summary.mapper';
import { ExportJob } from '@/modules/exports/domain/export-job.entity';
import { JsonFileExportJobRepository } from '@/modules/exports/infrastructure/repositories/json-file-export-job.repository';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { JsonFileImportJobRepository } from '@/modules/imports/infrastructure/repositories/json-file-import-job.repository';
import { createEntityId, parseEntityId } from '@/shared/domain/entity-id';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';

/** Import/export histories must stay deterministic even when multiple jobs share one timestamp. */
describe('import and export history repository ordering', () => {
	it('orders import jobs by newest timestamp and then stable id tie-breaker', async () => {
		const projectId = createEntityId();
		const store = new FakeJsonFileStore();
		const repository = new JsonFileImportJobRepository(
			store as unknown as JsonFileStoreService,
		);
		const first = createImportJob(
			projectId,
			parseEntityId('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
		);
		const second = createImportJob(
			projectId,
			parseEntityId('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
		);

		await repository.save(first);
		await repository.save(second);

		const listed = await repository.listByProjectId(projectId);

		expect(listed.map((job) => job.id)).toEqual([second.id, first.id]);
	});

	it('orders export jobs by newest timestamp and then stable id tie-breaker', async () => {
		const projectId = createEntityId();
		const actorUserId = createEntityId();
		const store = new FakeJsonFileStore();
		const repository = new JsonFileExportJobRepository(
			store as unknown as JsonFileStoreService,
		);
		const first = createExportJob({
			projectId,
			actorUserId,
			fileId: parseEntityId('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
		});
		const second = createExportJob({
			projectId,
			actorUserId,
			fileId: parseEntityId('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
		});

		await repository.save(first);
		await repository.save(second);

		const listed = await repository.listByProjectId(projectId);

		expect(listed.map((job) => job.id)).toEqual([second.id, first.id]);
		expect(toExportJobSummary(listed[0]!).sourceDocumentEtag).toBe(
			'W/"api-document-revision-1"',
		);
	});
});

class FakeJsonFileStore {
	private readonly collections = new Map<string, readonly Readonly<object>[]>();

	async readCollection<TRecord extends Readonly<object>>(
		key: JsonStoreCollectionKey,
	): Promise<readonly TRecord[]> {
		return [...(this.collections.get(key.toString()) ?? [])] as readonly TRecord[];
	}

	async mutateCollection<TRecord extends Readonly<object>>(
		key: JsonStoreCollectionKey,
		mutator: (records: readonly TRecord[]) => readonly TRecord[] | Promise<readonly TRecord[]>,
	): Promise<readonly TRecord[]> {
		const current = await this.readCollection<TRecord>(key);
		const next = await mutator(current);
		this.collections.set(key.toString(), [...next]);
		return next;
	}
}

function createImportJob(projectId: EntityId, id: EntityId): ImportJob {
	return ImportJob.rehydrate({
		id,
		projectId,
		sourceFormat: 'openapi-json',
		status: 'previewed',
		document: createCurrentApiDocumentFixture().document,
		warnings: [],
		createdAt: new Date('2026-06-30T12:00:00.000Z'),
		appliedAt: null,
	});
}

function createExportJob(input: {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly fileId: EntityId;
}): ExportJob {
	return ExportJob.rehydrate({
		id: input.fileId,
		projectId: input.projectId,
		actorUserId: input.actorUserId,
		status: 'completed',
		createdAt: new Date('2026-06-30T12:00:00.000Z'),
		artifact: {
			format: 'openapi-json',
			fileName: `${input.fileId}.openapi.json`,
			contentType: 'application/json',
			content: '{"openapi":"3.1.0"}',
			warnings: [],
			metadata: {
				title: 'History API',
				version: '1.0.0',
				operationCount: 1,
				generatedAt: '2026-06-30T12:00:00.000Z',
				sourceDocumentRevision: 1,
				sourceDocumentEtag: 'W/"api-document-revision-1"',
			},
		},
	});
}
