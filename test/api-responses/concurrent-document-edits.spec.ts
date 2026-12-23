import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import type { EnvService } from '@/platform/config/env.service';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { TransactionManager } from '@/shared/application/types/transaction-manager.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { SqlApiDocumentRepository } from '@/modules/api-documents/infrastructure/repositories/sql-api-document.repository';
import { DeleteApiResponseUseCase } from '@/modules/api-responses/application/use-cases/delete-api-response.use-case';
import { OpenApiResponseEditor } from '@/modules/api-responses/domain/openapi-response-editor.service';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { SqlAuditEventRepository } from '@/modules/audit-log/infrastructure/repositories/sql-audit-event.repository';
import { ParseOpenApiDocumentUseCase } from '@/modules/openapi-core/application/use-cases/parse-openapi-document.use-case';
import { EnvOpenApiLintPolicyEvaluatorService } from '@/modules/openapi-core/infrastructure/linting/env-openapi-lint-policy-evaluator.service';
import { SpectralOpenApiLinterService } from '@/modules/openapi-core/infrastructure/linting/spectral-openapi-linter.service';
import { BasicOpenApiNormalizerService } from '@/modules/openapi-core/infrastructure/normalization/basic-openapi-normalizer.service';
import { JsonOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/json-openapi-parser.service';
import { YamlOpenApiParserService } from '@/modules/openapi-core/infrastructure/parsers/yaml-openapi-parser.service';
import { BasicOpenApiStructuralValidatorService } from '@/modules/openapi-core/infrastructure/validation/basic-openapi-structural-validator.service';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { SqlTransactionManager } from '@/platform/database/sql-transaction-manager.service';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { createOpenApiDocumentFixture } from '../fixtures/openapi-document.fixture';

const actor: AuthenticatedActor = {
	userId: createEntityId(),
	displayName: 'Amir',
	email: 'amir@example.com',
	systemRole: 'member',
	source: 'local-session',
};

const clock: Clock = { now: () => new Date('2026-06-10T00:00:00.000Z') };

const allowEverything = {
	execute: () => Promise.resolve(undefined),
} as unknown as AuthorizeProjectActionUseCase;

/**
 * The If-Match revision check is only a guard if checking and saving happen atomically. These tests
 * run two editors at the same instant against the same revision on a real database.
 */
describe.each(databaseEngines)('concurrent document edits on $name', (engine) => {
	let database: SqlDatabase;
	let projectId: EntityId;
	let documents: SqlApiDocumentRepository;
	let auditEvents: SqlAuditEventRepository;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		const projects = new SqlProjectRepository(database);
		documents = new SqlApiDocumentRepository(database);
		auditEvents = new SqlAuditEventRepository(database);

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
		await projects.save(project);
		projectId = project.id;

		const withErrorResponse = new OpenApiResponseEditor().createResponse(
			createOpenApiDocumentFixture(),
			'/users/{id}',
			'get',
			{ statusCode: '500', description: 'Server failure' },
		);
		const parsed = await createParseUseCase().execute({
			sourceFormat: 'json',
			content: JSON.stringify(withErrorResponse),
		});
		await documents.saveCurrentDocument({
			projectId,
			sourceImportJobId: createEntityId(),
			document: parsed.document,
			revision: 1,
			importedAt: clock.now(),
			updatedAt: clock.now(),
		});
	});

	afterEach(async () => {
		await database.close();
	});

	function createParseUseCase(): ParseOpenApiDocumentUseCase {
		const env = { validationPolicy: 'warn' } as Pick<
			EnvService,
			'validationPolicy'
		> as EnvService;
		return new ParseOpenApiDocumentUseCase(
			new JsonOpenApiParserService(),
			new YamlOpenApiParserService(),
			new BasicOpenApiNormalizerService(),
			new BasicOpenApiStructuralValidatorService(),
			new SpectralOpenApiLinterService(),
			new EnvOpenApiLintPolicyEvaluatorService(env),
		);
	}

	function createDeleteUseCase(transactions: TransactionManager): DeleteApiResponseUseCase {
		return new DeleteApiResponseUseCase(
			new SqlProjectRepository(database),
			documents,
			allowEverything,
			new OpenApiResponseEditor(),
			createParseUseCase(),
			clock,
			transactions,
			new RecordAuditEventUseCase(auditEvents, clock),
		);
	}

	function deleteServerError(useCase: DeleteApiResponseUseCase): Promise<unknown> {
		return useCase.execute({
			projectId,
			actor,
			expectedRevision: 1,
			path: '/users/{id}',
			method: 'get',
			statusCode: '500',
		});
	}

	async function auditCount(): Promise<number> {
		return (await auditEvents.listByProjectId(projectId, { page: 1, pageSize: 50 })).meta
			.totalItems;
	}

	it('lets exactly one of two simultaneous edits against the same revision win', async () => {
		const transactions = new SqlTransactionManager(database, {
			databaseProvider: database.dialect,
		} as Pick<EnvService, 'databaseProvider'> as EnvService);
		const useCase = createDeleteUseCase(transactions);

		const outcomes = await Promise.allSettled([
			deleteServerError(useCase),
			deleteServerError(useCase),
		]);

		expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
		const rejected = outcomes.find((outcome) => outcome.status === 'rejected');
		expect(rejected).toMatchObject({ reason: { code: 'PRECONDITION_FAILED' } });
		expect((await documents.findCurrentByProjectId(projectId))?.revision).toBe(2);
		expect(await auditCount()).toBe(1);
	});

	it('leaves neither the document nor the audit log changed when the edit fails midway', async () => {
		const transactions = new SqlTransactionManager(database, {
			databaseProvider: database.dialect,
		} as Pick<EnvService, 'databaseProvider'> as EnvService);
		const failingAudit = {
			execute: () => Promise.reject(new Error('audit store unavailable')),
		} as unknown as RecordAuditEventUseCase;
		const useCase = new DeleteApiResponseUseCase(
			new SqlProjectRepository(database),
			documents,
			allowEverything,
			new OpenApiResponseEditor(),
			createParseUseCase(),
			clock,
			transactions,
			failingAudit,
		);

		await expect(deleteServerError(useCase)).rejects.toThrow('audit store unavailable');

		expect((await documents.findCurrentByProjectId(projectId))?.revision).toBe(1);
		expect(await auditCount()).toBe(0);
	});
});
