import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { CollaborationLock } from '@/modules/collaboration/domain/collaboration-lock.entity';
import { CollaborationPresence } from '@/modules/collaboration/domain/collaboration-presence.entity';
import { CollaborationResource } from '@/modules/collaboration/domain/collaboration-resource';
import { SqlCollaborationRepository } from '@/modules/collaboration/infrastructure/repositories/sql-collaboration.repository';
import { Project } from '@/modules/projects/domain/project.entity';
import { SqlProjectRepository } from '@/modules/projects/infrastructure/repositories/sql-project.repository';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';

const now = new Date('2026-06-10T00:00:00.000Z');
const later = new Date('2026-06-10T00:02:00.000Z');
const resource = CollaborationResource.create({
	kind: 'api_operation',
	path: '/pay',
	method: 'post',
}).toState();

describe.each(databaseEngines)('shared collaboration state on $name', (engine) => {
	let database: SqlDatabase;
	let projectId: EntityId;
	const owner = { userId: createEntityId(), displayName: 'رضا', email: null };

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		const project = Project.rehydrate({
			id: createEntityId(),
			namespaceId: defaultNamespaceId,
			name: 'Payments',
			description: null,
			validation: { lintPolicy: 'warn' },
			links: [],
			createdAt: now,
			updatedAt: now,
		});
		await new SqlProjectRepository(database).save(project);
		projectId = project.id;
	});

	afterEach(async () => {
		await database.close();
	});

	const lock = () =>
		CollaborationLock.create({
			id: createEntityId(),
			projectId,
			resource,
			owner,
			now,
			expiresAt: later,
		});

	const presence = () =>
		CollaborationPresence.create({
			id: createEntityId(),
			projectId,
			actor: owner,
			status: 'editing',
			resource,
			now,
			expiresAt: later,
		});

	/** As another server, or the same one after a restart, would see it. */
	const elsewhere = () => new SqlCollaborationRepository(database);

	it('is seen by whoever reads the database next', async () => {
		const taken = lock();
		const here = presence();
		await new SqlCollaborationRepository(database).saveLock(taken);
		await new SqlCollaborationRepository(database).savePresence(here);

		expect((await elsewhere().findLockById(projectId, taken.id))?.toState()).toEqual(
			taken.toState(),
		);
		expect((await elsewhere().findLockByResourceKey(projectId, resource.key))?.id).toBe(
			taken.id,
		);
		expect((await elsewhere().listPresence(projectId)).map((p) => p.toState())).toEqual([
			here.toState(),
		]);
	});

	it('replaces a renewed lock and a repeated heartbeat instead of adding more', async () => {
		const repository = elsewhere();
		const taken = lock();
		await repository.saveLock(taken);
		taken.renew({ now: later, expiresAt: new Date(later.getTime() + 1_000) });
		await repository.saveLock(taken);
		await repository.savePresence(presence());
		await repository.savePresence(presence());

		expect(await repository.listLocks(projectId)).toHaveLength(1);
		expect(await repository.listPresence(projectId)).toHaveLength(1);
	});

	it('forgets what has expired and what was released', async () => {
		const repository = elsewhere();
		const taken = lock();
		await repository.saveLock(taken);
		await repository.savePresence(presence());

		expect(await repository.countActive(now)).toEqual({ presences: 1, locks: 1 });
		await repository.deleteLock(projectId, taken.id);
		expect(await repository.deleteExpired(later)).toBe(1);
		expect(await repository.countActive(later)).toEqual({ presences: 0, locks: 0 });
	});

	it('goes with its project', async () => {
		const repository = elsewhere();
		await repository.saveLock(lock());

		await new SqlProjectRepository(database).delete(projectId);

		expect(await repository.listLocks(projectId)).toEqual([]);
	});
});
