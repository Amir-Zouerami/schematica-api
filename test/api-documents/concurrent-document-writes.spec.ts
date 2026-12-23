import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import type { EnvService } from '@/platform/config/env.service';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { RestoreApiDocumentRevisionUseCase } from '@/modules/api-documents/application/use-cases/restore-api-document-revision.use-case';
import { UpdateCurrentApiDocumentUseCase } from '@/modules/api-documents/application/use-cases/update-current-api-document.use-case';
import { SqlApiDocumentRepository } from '@/modules/api-documents/infrastructure/repositories/sql-api-document.repository';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { SqlAuditEventRepository } from '@/modules/audit-log/infrastructure/repositories/sql-audit-event.repository';
import { ApplyImportUseCase } from '@/modules/imports/application/use-cases/apply-import.use-case';
import { ImportJob } from '@/modules/imports/domain/import-job.entity';
import { OpenApiImportDiffService } from '@/modules/imports/domain/services/openapi-import-diff.service';
import { OpenApiImportMergeService } from '@/modules/imports/domain/services/openapi-import-merge.service';
import { SqlImportJobRepository } from '@/modules/imports/infrastructure/repositories/sql-import-job.repository';
import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { EnvOpenApiLintPolicyEvaluatorService } from '@/modules/openapi-core/infrastructure/linting/env-openapi-lint-policy-evaluator.service';
import { SpectralOpenApiLinterService } from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';
import { BasicOpenApiNormalizerService } from '@/modules/openapi-core/infrastructure/normalization/basic-openapi-normalizer.service';
import { JsonOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/json-openapi-parser.service';
import { YamlOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/yaml-openapi-parser.service';
import { BasicOpenApiStructuralValidatorService } from '@/modules/openapi-core/infrastructure/validation/basic-openapi-structural-validator.service';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { FixedClock } from '../fixtures/fixed-clock';
import { createOpenApiDocumentFixture } from '../fixtures/openapi-document.fixture';
import { createTransactionManager } from '../fixtures/sql-transaction-manager.fixture';

const clock = new FixedClock(new Date('2026-06-10T00:00:00.000Z'));
const actor: AuthenticatedActor = {
	userId: createEntityId(),
	displayName: 'Amir',
	email: 'amir@example.com',
	systemRole: 'member',
	source: 'local-session',
};
const allowEverything = {
	execute: () => Promise.resolve(),
} as Pick<AuthorizeProjectActionUseCase, 'execute'> as AuthorizeProjectActionUseCase;

/** Two writers holding the same If-Match revision: one wins, the other is told it is stale. */
describe.each(databaseEngines)('concurrent whole-document writes on $name', (engine) => {
	let database: SqlDatabase;
	let projectId: EntityId;
	let projects: SqlProjectRepository;
	let documents: SqlApiDocumentRepository;
	let importJobs: SqlImportJobRepository;
	let audit: RecordAuditEventUseCase;
	let parse: ParseOpenApiDocumentUseCase;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		projects = new SqlProjectRepository(database);
		documents = new SqlApiDocumentRepository(database);
		importJobs = new SqlImportJobRepository(database);
		audit = new RecordAuditEventUseCase(new SqlAuditEventRepository(database), clock);
		const env: Pick<EnvService, 'validationPolicy'> = { validationPolicy: 'warn' };
		parse = new ParseOpenApiDocumentUseCase(
			new JsonOpenApiParserService(),
			new YamlOpenApiParserService(),
			new BasicOpenApiNormalizerService(),
			new BasicOpenApiStructuralValidatorService(),
			new SpectralOpenApiLinterService(),
			new EnvOpenApiLintPolicyEvaluatorService(env as EnvService),
		);
		projectId = createEntityId();
		await projects.save(
			Project.rehydrate({
				id: projectId,
				namespaceId: defaultNamespaceId,
				name: 'Payments',
				description: null,
				validation: { lintPolicy: 'warn' },
				links: [],
				createdAt: clock.now(),
				updatedAt: clock.now(),
			}),
		);
	});

	afterEach(async () => {
		await database.close();
	});

	const content = () => JSON.stringify(createOpenApiDocumentFixture());

	async function seedDocument(): Promise<void> {
		const { document } = await parse.execute({ sourceFormat: 'json', content: content() });
		await documents.saveCurrentDocument({
			projectId,
			sourceImportJobId: createEntityId(),
			document,
			revision: 1,
			importedAt: clock.now(),
			updatedAt: clock.now(),
		});
	}

	async function expectOneWinner(write: (attempt: number) => Promise<unknown>, revision: number) {
		const outcomes = await Promise.allSettled([write(0), write(1)]);

		expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
		expect(outcomes.find((outcome) => outcome.status === 'rejected')).toMatchObject({
			reason: { code: 'PRECONDITION_FAILED' },
		});
		expect((await documents.findCurrentByProjectId(projectId))?.revision).toBe(revision);
	}

	it('replaces the document once', async () => {
		await seedDocument();
		const useCase = new UpdateCurrentApiDocumentUseCase(
			projects,
			documents,
			allowEverything,
			parse,
			clock,
			createTransactionManager(database),
			audit,
		);

		await expectOneWinner(
			() =>
				useCase.execute({
					projectId,
					actor,
					expectedRevision: 1,
					sourceFormat: 'json',
					content: content(),
				}),
			2,
		);
	});

	it('restores a revision once', async () => {
		await seedDocument();
		const useCase = new RestoreApiDocumentRevisionUseCase(
			projects,
			documents,
			allowEverything,
			clock,
			createTransactionManager(database),
			audit,
		);

		await expectOneWinner(
			() =>
				useCase.execute({
					projectId,
					actor,
					targetRevision: 1,
					expectedCurrentRevision: 1,
				}),
			2,
		);
	});

	it.each([
		{ name: 'the first import', seeded: false, expectedRevision: 0, revision: 1 },
		{ name: 'an import over a document', seeded: true, expectedRevision: 1, revision: 2 },
	])('applies $name once', async ({ seeded, expectedRevision, revision }) => {
		if (seeded) await seedDocument();
		const { document, warnings } = await parse.execute({
			sourceFormat: 'json',
			content: content(),
		});
		const jobs = [0, 1].map(() =>
			ImportJob.create({
				projectId,
				sourceFormat: 'openapi-json',
				document,
				warnings: warnings.flatMap((warning) =>
					warning.severity === 'error'
						? []
						: [{ ...warning, severity: warning.severity }],
				),
				createdAt: clock.now(),
			}),
		);
		for (const job of jobs) await importJobs.save(job);
		const useCase = new ApplyImportUseCase(
			projects,
			importJobs,
			documents,
			clock,
			createTransactionManager(database),
			allowEverything,
			parse,
			new OpenApiImportMergeService(),
			new OpenApiImportDiffService(),
			audit,
			{ execute: () => Promise.reject(new Error('No environments are created here.')) },
		);

		await expectOneWinner(
			(attempt) =>
				useCase.execute({
					projectId,
					actor,
					importJobId: jobs[attempt]?.id ?? createEntityId(),
					mode: 'replace',
					deleteMissing: false,
					expectedRevision,
				}),
			revision,
		);
	});
});
