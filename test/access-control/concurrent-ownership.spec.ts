import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuditRecorder } from '@/modules/audit-log/application/types/audit-recorder.interface';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { AuthorizeProjectActionUseCase } from '@/modules/access-control/application/use-cases/authorize-project-action.use-case';
import { DeleteProjectMembershipUseCase } from '@/modules/access-control/application/use-cases/delete-project-membership.use-case';
import { UpsertProjectMembershipUseCase } from '@/modules/access-control/application/use-cases/upsert-project-membership.use-case';
import { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import { SqlProjectMembershipRepository } from '@/modules/access-control/infrastructure/repositories/sql-project-membership.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { FixedClock } from '../fixtures/fixed-clock';
import { rolesFromMemberships } from '../fixtures/project-roles.fixture';
import { createTransactionManager } from '../fixtures/sql-transaction-manager.fixture';

const clock = new FixedClock(new Date('2026-06-10T00:00:00.000Z'));

const unrecorded: AuditRecorder = { execute: vi.fn<AuditRecorder['execute']>() };

const actorOf = (userId: EntityId): AuthenticatedActor => ({
	userId,
	displayName: 'Owner',
	email: null,
	systemRole: 'member',
	source: 'local-session',
});

describe.each(databaseEngines)('concurrent ownership changes on $name', (engine) => {
	const projectId = createEntityId();
	const first = createEntityId();
	const second = createEntityId();
	let database: SqlDatabase;
	let memberships: SqlProjectMembershipRepository;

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
		memberships = new SqlProjectMembershipRepository(database);
		for (const userId of [first, second]) {
			await memberships.save(
				ProjectMembership.create({
					projectId,
					userId,
					role: 'owner',
					createdAt: clock.now(),
				}),
			);
		}
	});

	afterEach(async () => {
		await database.close();
	});

	async function ownerCount(): Promise<number> {
		const members = await memberships.listByProjectId(projectId);
		return members.filter((member) => member.role === 'owner').length;
	}

	it('keeps an owner when two owners demote each other', async () => {
		const useCase = new UpsertProjectMembershipUseCase(
			memberships,
			clock,
			new AuthorizeProjectActionUseCase(rolesFromMemberships(memberships)),
			createTransactionManager(database),
			unrecorded,
		);
		const demote = (actorUserId: typeof first, targetUserId: typeof first) =>
			useCase.execute({
				projectId,
				actor: actorOf(actorUserId),
				targetUserId,
				role: 'viewer',
			});

		await Promise.allSettled([demote(first, second), demote(second, first)]);

		expect(await ownerCount()).toBe(1);
	});

	it('keeps an owner when two owners remove each other', async () => {
		const useCase = new DeleteProjectMembershipUseCase(
			memberships,
			new AuthorizeProjectActionUseCase(rolesFromMemberships(memberships)),
			createTransactionManager(database),
			unrecorded,
		);
		const remove = (actorUserId: typeof first, targetUserId: typeof first) =>
			useCase.execute({ projectId, actor: actorOf(actorUserId), targetUserId });

		await Promise.allSettled([remove(first, second), remove(second, first)]);

		expect(await ownerCount()).toBe(1);
	});
});
