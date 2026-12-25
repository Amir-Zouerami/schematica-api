import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import type { EnvService } from '@/platform/config/env.service';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { Clock } from '@/shared/application/types/clock.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { CreateApiEnvironmentUseCase } from '@/modules/api-environments/application/use-cases/create-api-environment.use-case';
import { SqlApiEnvironmentRepository } from '@/modules/api-environments/infrastructure/repositories/sql-api-environment.repository';
import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { SqlAuditEventRepository } from '@/modules/audit-log/infrastructure/repositories/sql-audit-event.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { SqlTransactionManager } from '@/platform/database/sql-transaction-manager.service';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { testCipher } from '../fixtures/secret-cipher.fixture';

const actor: AuthenticatedActor = {
	userId: createEntityId(),
	displayName: 'Amir',
	email: 'amir@example.com',
	systemRole: 'member',
	source: 'local-session',
};
const clock: Clock = { now: () => new Date('2026-06-10T00:00:00.000Z') };

describe.each(databaseEngines)('concurrent environment creation on $name', (engine) => {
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

	it('answers the loser with a conflict instead of a database error', async () => {
		const environments = new SqlApiEnvironmentRepository(database, testCipher);
		const useCase = new CreateApiEnvironmentUseCase(
			{
				execute: () => Promise.resolve(undefined),
			} as unknown as AuthorizeProjectActionUseCase,
			environments,
			clock,
			new SqlTransactionManager(database, {
				databaseProvider: database.dialect,
			} as Pick<EnvService, 'databaseProvider'> as EnvService),
			new RecordAuditEventUseCase(new SqlAuditEventRepository(database), clock),
		);
		const create = () =>
			useCase.execute({
				projectId,
				actor,
				name: 'Staging',
				description: null,
				variables: [],
			});

		const outcomes = await Promise.allSettled([create(), create()]);

		expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1);
		expect(outcomes.find((outcome) => outcome.status === 'rejected')).toMatchObject({
			reason: { code: 'RESOURCE_CONFLICT' },
		});
		expect(await environments.listByProject(projectId)).toHaveLength(1);
	});
});
