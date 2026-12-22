import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { ListMyProjectInvitationsUseCase } from '@/modules/project-invitations/application/use-cases/list-my-project-invitations.use-case';
import { ProjectInvitation } from '@/modules/project-invitations/domain/project-invitation.entity';
import { SqlProjectInvitationRepository } from '@/modules/project-invitations/infrastructure/repositories/sql-project-invitation.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { FixedClock } from '../fixtures/fixed-clock';
import { provenAddress } from '../fixtures/proven-address.fixture';

const clock = new FixedClock(new Date('2026-06-10T00:00:00.000Z'));

describe.each(databaseEngines)('invitations for the signed-in user on $name', (engine) => {
	let database: SqlDatabase;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
	});

	afterEach(async () => {
		await database.close();
	});

	it('names the project, which an invitee cannot read yet', async () => {
		const projects = new SqlProjectRepository(database);
		const invitations = new SqlProjectInvitationRepository(database);
		const projectId = createEntityId();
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
		await invitations.save(
			ProjectInvitation.create({
				id: createEntityId(),
				projectId,
				email: 'sara@example.com',
				role: 'editor',
				inviter: {
					userId: createEntityId(),
					displayName: 'Amir',
					email: 'amir@example.com',
				},
				createdAt: clock.now(),
				expiresAt: new Date('2026-07-10T00:00:00.000Z'),
			}),
		);
		const useCase = new ListMyProjectInvitationsUseCase(
			invitations,
			clock,
			projects,
			provenAddress('sara@example.com'),
		);

		const result = await useCase.execute({
			actor: {
				userId: createEntityId(),
				displayName: 'Sara',
				email: 'sara@example.com',
				systemRole: 'member',
				source: 'local-session',
			},
		});

		expect(result).toMatchObject([{ projectName: 'Payments', role: 'editor' }]);
	});
});
