import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { AuditEvent } from '@/modules/audit-log/domain/audit-event.entity';
import { SqlAuditEventRepository } from '@/modules/audit-log/infrastructure/repositories/sql-audit-event.repository';
import { ExportJob } from '@/modules/exports/domain/export-job.entity';
import { SqlExportJobRepository } from '@/modules/exports/infrastructure/repositories/sql-export-job.repository';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { SqlImportJobRepository } from '@/modules/imports/infrastructure/repositories/sql-import-job.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { createOpenApiDocumentFixture } from '../fixtures/openapi-document.fixture';

describe.each(databaseEngines)('history repositories on $name', (engine) => {
	let database: SqlDatabase;
	let projectId: EntityId;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		const project = Project.rehydrate({
			id: createEntityId(),
			namespaceId: defaultNamespaceId,
			name: 'Payments',
			description: null,
			validation: { lintPolicy: 'warn' },
			links: [],
			createdAt: new Date('2026-06-01T00:00:00.000Z'),
			updatedAt: new Date('2026-06-01T00:00:00.000Z'),
		});
		await new SqlProjectRepository(database).save(project);
		projectId = project.id;
	});

	afterEach(async () => {
		await database.close();
	});

	describe('audit events', () => {
		function event(
			occurredAt: string,
			overrides: Partial<{
				readonly metadata: Record<string, unknown>;
				readonly withActor: boolean;
			}> = {},
		): AuditEvent {
			return AuditEvent.create({
				id: createEntityId(),
				projectId,
				action: 'api_operation.created',
				...(overrides.withActor === false
					? {}
					: { actor: { type: 'user', id: createEntityId(), displayName: 'Amir' } }),
				subject: { type: 'api_operation', id: createEntityId() },
				summary: 'Created GET /users',
				metadata: overrides.metadata ?? {
					path: '/users',
					nested: { count: 2, list: [1, 'a'] },
				},
				occurredAt: new Date(occurredAt),
			});
		}

		it('stores events and reads them back with their metadata intact', async () => {
			const repository = new SqlAuditEventRepository(database);
			const saved = event('2026-06-01T00:00:00.000Z');
			await repository.append(saved);

			const page = await repository.listByProjectId(projectId, { page: 1, pageSize: 10 });

			expect(page.items.map((entry) => entry.toState())).toEqual([saved.toState()]);
		});

		it('keeps events without an actor id or subject id', async () => {
			const repository = new SqlAuditEventRepository(database);
			const anonymous = AuditEvent.create({
				id: createEntityId(),
				projectId,
				action: 'api_document.replaced',
				actor: { type: 'system' },
				subject: { type: 'api_document' },
				summary: 'Replaced',
				occurredAt: new Date('2026-06-01T00:00:00.000Z'),
			});
			await repository.append(anonymous);

			const [stored] = (
				await repository.listByProjectId(projectId, { page: 1, pageSize: 10 })
			).items;

			expect(stored?.toState().actor).toEqual({ type: 'system' });
			expect(stored?.toState().subject).toEqual({ type: 'api_document' });
		});

		it('pages newest first with accurate totals', async () => {
			const repository = new SqlAuditEventRepository(database);
			const oldest = event('2026-06-01T00:00:00.000Z');
			const middle = event('2026-06-02T00:00:00.000Z');
			const newest = event('2026-06-03T00:00:00.000Z');
			for (const entry of [middle, newest, oldest]) await repository.append(entry);

			const first = await repository.listByProjectId(projectId, { page: 1, pageSize: 2 });
			const second = await repository.listByProjectId(projectId, { page: 2, pageSize: 2 });

			expect(first.items.map((entry) => entry.toState().id)).toEqual([
				newest.toState().id,
				middle.toState().id,
			]);
			expect(second.items.map((entry) => entry.toState().id)).toEqual([oldest.toState().id]);
			expect(first.meta).toEqual({ page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
		});

		it('survives the deletion of its project so history stays reviewable', async () => {
			const repository = new SqlAuditEventRepository(database);
			await repository.append(event('2026-06-01T00:00:00.000Z'));

			await new SqlProjectRepository(database).delete(projectId);

			expect(
				(await repository.listByProjectId(projectId, { page: 1, pageSize: 10 })).items,
			).toHaveLength(1);
		});

		it('ignores a repeated append of the same event id', async () => {
			const repository = new SqlAuditEventRepository(database);
			const saved = event('2026-06-01T00:00:00.000Z');
			await repository.append(saved);
			await repository.append(saved);

			expect(
				(await repository.listByProjectId(projectId, { page: 1, pageSize: 10 })).meta
					.totalItems,
			).toBe(1);
		});
	});

	describe('import jobs', () => {
		function importJob(
			createdAt: string,
			status: 'previewed' | 'applied' = 'previewed',
		): ImportJob {
			const document = createOpenApiDocumentFixture();
			return ImportJob.rehydrate({
				id: createEntityId(),
				projectId,
				sourceFormat: 'openapi-yaml',
				status,
				document: {
					title: 'Payments',
					version: '1.0.0',
					openapiVersion: '3.1',
					pathCount: 2,
					operationCount: 3,
					schemaCount: 4,
					document,
				},
				warnings: [
					{
						severity: 'warning',
						category: 'spec',
						code: 'path-params',
						message: 'm',
						path: '$.paths',
					},
					{
						severity: 'info',
						category: 'style',
						code: 'operation-tags',
						message: 'n',
						path: '$',
					},
				],
				environments: [
					{
						name: 'Staging',
						variables: [
							{
								key: 'baseUrl',
								value: 'https://staging.example.com',
								enabled: true,
								secret: false,
								description: null,
							},
						],
					},
				],
				createdAt: new Date(createdAt),
				appliedAt: status === 'applied' ? new Date('2026-06-09T00:00:00.000Z') : null,
			});
		}

		it('round-trips a job with its document snapshot and warnings', async () => {
			const repository = new SqlImportJobRepository(database);
			const saved = importJob('2026-06-01T00:00:00.000Z', 'applied');
			await repository.save(saved);

			expect((await repository.findById(saved.toState().id))?.toState()).toEqual(
				saved.toState(),
			);
		});

		it('updates a job in place when its status changes', async () => {
			const repository = new SqlImportJobRepository(database);
			const previewed = importJob('2026-06-01T00:00:00.000Z');
			await repository.save(previewed);
			await repository.save(
				ImportJob.rehydrate({
					...previewed.toState(),
					status: 'applied',
					appliedAt: new Date('2026-06-02T00:00:00.000Z'),
				}),
			);

			expect(await repository.listByProjectId(projectId)).toHaveLength(1);
			expect((await repository.findById(previewed.toState().id))?.toState().status).toBe(
				'applied',
			);
		});

		it('lists the project history newest first', async () => {
			const repository = new SqlImportJobRepository(database);
			const older = importJob('2026-06-01T00:00:00.000Z');
			const newer = importJob('2026-06-05T00:00:00.000Z');
			await repository.save(older);
			await repository.save(newer);

			expect(
				(await repository.listByProjectId(projectId)).map((entry) => entry.toState().id),
			).toEqual([newer.toState().id, older.toState().id]);
		});
	});

	describe('export jobs', () => {
		function exportJob(createdAt: string): ExportJob {
			return ExportJob.rehydrate({
				id: createEntityId(),
				projectId,
				actorUserId: createEntityId(),
				status: 'completed',
				artifact: {
					format: 'openapi-json',
					fileName: 'payments.json',
					contentType: 'application/json',
					content: '{"openapi":"3.1.0","note":"unicode: امیر"}',
					warnings: [
						{ code: 'A', message: 'with path', path: '$.x' },
						{ code: 'B', message: 'without path' },
					],
					metadata: {
						title: 'Payments',
						version: '1.0.0',
						operationCount: 3,
						generatedAt: '2026-06-01T00:00:00.000Z',
						sourceDocumentRevision: 4,
						sourceDocumentEtag: 'W/"api-document-revision-4"',
					},
				},
				createdAt: new Date(createdAt),
			});
		}

		it('round-trips the exact artifact content and its warnings', async () => {
			const repository = new SqlExportJobRepository(database);
			const saved = exportJob('2026-06-01T00:00:00.000Z');
			await repository.save(saved);

			expect((await repository.findById(saved.toState().id))?.toState()).toEqual(
				saved.toState(),
			);
		});

		it('lists summaries without loading artifact content, in the same order', async () => {
			const repository = new SqlExportJobRepository(database);
			const older = exportJob('2026-06-01T00:00:00.000Z');
			const newer = exportJob('2026-06-05T00:00:00.000Z');
			await repository.save(older);
			await repository.save(newer);

			const summaries = await repository.listSummariesByProjectId(projectId);

			expect(summaries.map((entry) => entry.id)).toEqual([
				newer.toState().id,
				older.toState().id,
			]);
			expect(summaries[0]).toMatchObject({
				fileName: 'payments.json',
				format: 'openapi-json',
				warningCount: 2,
				operationCount: 3,
				sourceDocumentRevision: 4,
			});
			expect(summaries[0]).not.toHaveProperty('content');
		});

		it('lists the project history newest first and deletes it with the project', async () => {
			const repository = new SqlExportJobRepository(database);
			const older = exportJob('2026-06-01T00:00:00.000Z');
			const newer = exportJob('2026-06-05T00:00:00.000Z');
			await repository.save(older);
			await repository.save(newer);

			expect(
				(await repository.listByProjectId(projectId)).map((entry) => entry.toState().id),
			).toEqual([newer.toState().id, older.toState().id]);

			await repository.deleteByProject(projectId);
			expect(await repository.listByProjectId(projectId)).toEqual([]);
		});
	});
});
