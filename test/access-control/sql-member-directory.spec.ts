import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { SqlMemberDirectory } from '@/modules/access-control/infrastructure/repositories/sql-member-directory.repository';
import { SqlLocalAuthUserRepository } from '@/platform/auth/repositories/sql-local-auth-user.repository';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';

describe.each(databaseEngines)('member directory on $name', (engine) => {
	let database: SqlDatabase;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
	});

	afterEach(async () => {
		await database.close();
	});

	it('returns names and emails for known users and skips unknown ones', async () => {
		const userId = createEntityId();
		await new SqlLocalAuthUserRepository(database).save({
			id: userId,
			email: 'amir@example.com',
			displayName: 'امیر',
			passwordHash: 'hash',
			passwordSalt: 'salt',
			status: 'active',
			systemRole: 'member',
			createdAt: '2026-06-26T10:00:00.000Z',
			updatedAt: '2026-06-26T10:00:00.000Z',
			lastLoginAt: null,
		});
		const directory = new SqlMemberDirectory(database);

		const profiles = await directory.findProfiles([userId, createEntityId()]);

		expect([...profiles]).toEqual([
			[userId, { displayName: 'امیر', email: 'amir@example.com' }],
		]);
		await expect(directory.findProfiles([])).resolves.toEqual(new Map());
	});
});
