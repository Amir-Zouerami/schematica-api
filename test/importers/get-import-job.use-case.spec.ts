import { describe, expect, it } from 'vitest';

import type { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import type { ImportJobRepository } from '@/modules/imports/application/types/import-job-repository.interface';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { GetImportJobUseCase } from '@/modules/imports/application/use-cases/get-import-job.use-case';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { Project } from '@/modules/projects/domain/project.entity';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';

/** Import detail reads the exact staged normalized snapshot that users reviewed before applying. */
describe('GetImportJobUseCase', () => {
	it('returns the normalized import document after project authorization', async () => {
		const projectId = createEntityId();
		const actorUserId = createEntityId();
		const project = Project.create({
			id: projectId,
			namespaceId: defaultNamespaceId,
			name: 'Schematica',
			createdAt: new Date('2026-01-01T00:00:00.000Z'),
		});
		const importJob = ImportJob.create({
			projectId,
			sourceFormat: 'openapi-json',
			document: createCurrentApiDocumentFixture({ title: 'API فارسی' }).document,
			warnings: [
				{
					severity: 'warning',
					category: 'spec',
					code: 'PERSIAN_DESCRIPTION',
					message: 'توضیح فارسی حفظ شد',
					path: '$.info.description',
				},
			],
			createdAt: new Date('2026-02-01T00:00:00.000Z'),
		});
		const authorizations: string[] = [];
		const projects: ProjectRepository = {
			async save(): Promise<void> {},
			async findByName(): Promise<Project | null> {
				return null;
			},
			async operationCounts(): Promise<ReadonlyMap<EntityId, number>> {
				return new Map();
			},
			async findById(candidateProjectId: EntityId): Promise<Project | null> {
				return candidateProjectId === projectId ? project : null;
			},
			async list() {
				return { items: [], meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 } };
			},
			async listByIds() {
				return { items: [], meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 } };
			},
			async delete(): Promise<boolean> {
				return false;
			},
		};
		const importJobs: ImportJobRepository = {
			async save(): Promise<void> {},
			async findById(candidateImportJobId: EntityId): Promise<ImportJob | null> {
				return candidateImportJobId === importJob.id ? importJob : null;
			},
			async listByProjectId(): Promise<readonly ImportJob[]> {
				return [importJob];
			},
		};
		const authorize = {
			async execute(input: { readonly permission: string }): Promise<void> {
				authorizations.push(input.permission);
			},
		} as unknown as AuthorizeProjectActionUseCase;

		const result = await new GetImportJobUseCase(projects, importJobs, authorize).execute({
			projectId,
			importJobId: importJob.id,
			actor: {
				userId: actorUserId,
				displayName: 'Amir',
				email: null,
				systemRole: 'member',
				source: 'development-header',
			},
		});

		expect(result.id).toBe(importJob.id);
		expect(result.document.title).toBe('API فارسی');
		expect(result.warnings).toHaveLength(1);
		expect(result.warnings[0]?.message).toBe('توضیح فارسی حفظ شد');
		expect(authorizations).toEqual(['import.preview']);
	});
});
