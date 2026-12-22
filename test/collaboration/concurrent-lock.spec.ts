import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

import { RecordAuditEventUseCase } from '@/modules/audit-log/application/use-cases/record-audit-event.use-case';
import { SqlAuditEventRepository } from '@/modules/audit-log/infrastructure/repositories/sql-audit-event.repository';
import { AcquireCollaborationLockUseCase } from '@/modules/collaboration/application/use-cases/acquire-collaboration-lock.use-case';
import { CollaborationResource } from '@/modules/collaboration/domain/collaboration-resource';
import { SqlCollaborationRepository } from '@/modules/collaboration/infrastructure/repositories/sql-collaboration.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { FixedClock } from '../fixtures/fixed-clock';
import { createTransactionManager } from '../fixtures/sql-transaction-manager.fixture';

const clock = new FixedClock(new Date('2026-06-10T00:00:00.000Z'));

function editor(displayName: string): AuthenticatedActor {
	return {
		userId: createEntityId(),
		displayName,
		email: null,
		systemRole: 'member',
		source: 'local-session',
	};
}

describe.each(databaseEngines)('concurrent lock acquisition on $name', (engine) => {
	const projectId = createEntityId();
	let database: SqlDatabase;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		await new SqlProjectRepository(database).save(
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

	it('gives the lock to only one of two editors', async () => {
		const collaboration = new SqlCollaborationRepository(database);
		const useCase = new AcquireCollaborationLockUseCase(
			{ execute: () => Promise.resolve() } as Pick<
				AuthorizeProjectActionUseCase,
				'execute'
			> as AuthorizeProjectActionUseCase,
			collaboration,
			{
				lockTtlSeconds: 60,
				presenceTtlSeconds: 45,
				websocketEnabled: false,
				websocketPath: '/socket.io',
			},
			clock,
			new RecordAuditEventUseCase(new SqlAuditEventRepository(database), clock),
			createTransactionManager(database),
		);
		const resource = CollaborationResource.create({ kind: 'api_document' }).toState();
		const acquire = (actor: AuthenticatedActor) =>
			useCase.execute({ projectId, actor, resource });

		const outcomes = await Promise.allSettled([
			acquire(editor('First')),
			acquire(editor('Second')),
		]);

		expect(outcomes.map((outcome) => outcome.status).sort()).toEqual(['fulfilled', 'rejected']);
		expect(outcomes.find((outcome) => outcome.status === 'rejected')).toMatchObject({
			reason: { code: 'RESOURCE_CONFLICT' },
		});
	});
});
