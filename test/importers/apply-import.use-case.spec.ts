import { describe, expect, it } from 'vitest';

import type { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import type { ApiDocumentRepository } from '@/modules/api-documents/application/types/api-document-repository.interface';
import type { CurrentApiDocumentState } from '@/modules/api-documents/domain/types/current-api-document-state.interface';
import type { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import type { ApplyImportCommand } from '@/modules/imports/application/types/apply-import.command';
import type { ImportJobRepository } from '@/modules/imports/application/types/import-job-repository.interface';
import type { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import type { ProjectRepository } from '@/modules/projects/application/types/project-repository.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { ApplyImportUseCase } from '@/modules/imports/application/use-cases/apply-import.use-case';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { OpenApiImportDiffService } from '@/modules/imports/domain/services/openapi-import-diff.service';
import { OpenApiImportMergeService } from '@/modules/imports/domain/services/openapi-import-merge.service';
import { Project } from '@/modules/projects/domain/project.entity';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';
import { passthroughTransactions } from '../fixtures/passthrough-transaction-manager.fixture';

/** Import apply is a destructive document write, so it must obey the same revision guard as editors. */
describe('ApplyImportUseCase revision preconditions', () => {
	it('rejects a stale import apply when the active document revision changed', async () => {
		const harness = createHarness({ currentRevision: 4 });

		await expect(
			harness.useCase.execute(harness.command({ expectedRevision: 3 })),
		).rejects.toMatchObject({
			code: 'PRECONDITION_FAILED',
			message:
				'The API document changed since you loaded it, so this edit was not applied. Reload it and make the change again.',
		});
		expect(harness.savedDocuments).toHaveLength(0);
		expect(harness.savedImportJobs).toHaveLength(0);
	});

	it('requires the revision zero sentinel when applying the first import to an empty project', async () => {
		const harness = createHarness({ currentRevision: null });

		await expect(
			harness.useCase.execute(harness.command({ expectedRevision: 1 })),
		).rejects.toMatchObject({
			code: 'PRECONDITION_FAILED',
			message:
				'Active API document is absent; use revision 0 when applying the first import.',
		});
		expect(harness.savedDocuments).toHaveLength(0);
		expect(harness.savedImportJobs).toHaveLength(0);
	});

	it('creates revision one when the first import uses revision zero', async () => {
		const harness = createHarness({ currentRevision: null });

		const result = await harness.useCase.execute(harness.command({ expectedRevision: 0 }));

		expect(result.revision).toBe(1);
		expect(harness.savedDocuments).toHaveLength(1);
		expect(harness.savedDocuments[0]?.revision).toBe(1);
		expect(harness.savedImportJobs[0]?.status).toBe('applied');
		expect(harness.auditActions).toEqual(['project.import_applied']);
	});
});

function createHarness(options: { readonly currentRevision: number | null }) {
	const projectId = createEntityId();
	const actorUserId = createEntityId();
	const project = Project.create({
		id: projectId,
		namespaceId: defaultNamespaceId,
		name: 'Schematica',
		createdAt: new Date('2026-01-01T00:00:00.000Z'),
	});
	const incomingDocument = createCurrentApiDocumentFixture({ title: 'Imported API' }).document;
	const importJob = ImportJob.create({
		projectId,
		sourceFormat: 'openapi-json',
		document: incomingDocument,
		warnings: [],
		createdAt: new Date('2026-01-02T00:00:00.000Z'),
	});
	const currentDocument =
		options.currentRevision === null
			? null
			: {
					...createCurrentApiDocumentFixture({ title: 'Current API' }),
					projectId,
					revision: options.currentRevision,
				};
	const savedDocuments: CurrentApiDocumentState[] = [];
	const savedImportJobs: ImportJob[] = [];
	const auditActions: string[] = [];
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
		async save(job: ImportJob): Promise<void> {
			savedImportJobs.push(job);
		},
		async findById(candidateImportJobId: EntityId): Promise<ImportJob | null> {
			return candidateImportJobId === importJob.id ? importJob : null;
		},
		async listByProjectId(): Promise<readonly ImportJob[]> {
			return [importJob];
		},
	};
	const documents: ApiDocumentRepository = {
		async saveCurrentDocument(document: CurrentApiDocumentState): Promise<void> {
			savedDocuments.push(document);
		},
		async findCurrentByProjectId(
			candidateProjectId: EntityId,
		): Promise<CurrentApiDocumentState | null> {
			return candidateProjectId === projectId ? currentDocument : null;
		},
		async listRevisionsByProjectId() {
			return [];
		},
		async findRevisionByProjectId() {
			return null;
		},
	};
	const clock: Clock = { now: () => new Date('2026-01-03T00:00:00.000Z') };
	const transactions = passthroughTransactions;
	const authorize = {
		async execute(): Promise<void> {},
	} as unknown as AuthorizeProjectActionUseCase;
	const parseOpenApiDocument = {
		async execute(): Promise<{
			readonly document: typeof incomingDocument;
			readonly warnings: [];
		}> {
			return { document: incomingDocument, warnings: [] };
		},
	} as unknown as ParseOpenApiDocumentUseCase;
	const recordAuditEvent = {
		async execute(input: { readonly action: string }): Promise<void> {
			auditActions.push(input.action);
		},
	} as unknown as RecordAuditEventUseCase;
	const useCase = new ApplyImportUseCase(
		projects,
		importJobs,
		documents,
		clock,
		transactions,
		authorize,
		parseOpenApiDocument,
		new OpenApiImportMergeService(),
		new OpenApiImportDiffService(),
		recordAuditEvent,
		{ execute: () => Promise.reject(new Error('No environments are created here.')) },
	);
	const command = (input: { readonly expectedRevision: number }): ApplyImportCommand => ({
		projectId,
		importJobId: importJob.id,
		actor: {
			userId: actorUserId,
			displayName: 'Amir',
			email: null,
			systemRole: 'member',
			source: 'development-header',
		},
		mode: 'replace',
		deleteMissing: false,
		expectedRevision: input.expectedRevision,
	});

	return {
		useCase,
		command,
		savedDocuments,
		savedImportJobs,
		auditActions,
	};
}
