import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { LocalAuthApiTokenState } from '@/platform/auth/types/local-auth-api-token-state.interface';
import type { LocalAuthSessionState } from '@/platform/auth/types/local-auth-session-state.interface';
import type { LocalAuthUserState } from '@/platform/auth/types/local-auth-user-state.interface';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { SqlLocalAuthApiTokenRepository } from '@/platform/auth/repositories/sql-local-auth-api-token.repository';
import { SqlLocalAuthSessionRepository } from '@/platform/auth/repositories/sql-local-auth-session.repository';
import { SqlLocalAuthUserRepository } from '@/platform/auth/repositories/sql-local-auth-user.repository';
import { createEntityId } from '@/shared/domain/entity-id';

import { createMigratedDatabase, databaseEngines } from '../database/engines';

const now = '2026-06-26T12:00:00.000Z';
const future = '2026-07-26T12:00:00.000Z';
const past = '2026-06-01T12:00:00.000Z';

function user(overrides: Partial<LocalAuthUserState> = {}): LocalAuthUserState {
	return {
		id: createEntityId(),
		email: `${createEntityId()}@example.com`,
		displayName: 'Amir',
		passwordHash: 'hash',
		passwordSalt: 'salt',
		status: 'active',
		createdAt: '2026-06-01T00:00:00.000Z',
		updatedAt: '2026-06-01T00:00:00.000Z',
		lastLoginAt: null,
		...overrides,
	};
}

function session(
	userId: LocalAuthSessionState['userId'],
	overrides: Partial<LocalAuthSessionState> = {},
): LocalAuthSessionState {
	return {
		id: createEntityId(),
		userId,
		tokenHash: `session-${createEntityId()}`,
		createdAt: '2026-06-02T00:00:00.000Z',
		expiresAt: future,
		lastUsedAt: '2026-06-02T00:00:00.000Z',
		revokedAt: null,
		...overrides,
	};
}

function apiToken(
	userId: LocalAuthApiTokenState['userId'],
	overrides: Partial<LocalAuthApiTokenState> = {},
): LocalAuthApiTokenState {
	return {
		id: createEntityId(),
		userId,
		name: 'ci',
		tokenHash: `token-${createEntityId()}`,
		createdAt: '2026-06-02T00:00:00.000Z',
		expiresAt: null,
		lastUsedAt: null,
		revokedAt: null,
		...overrides,
	};
}

describe.each(databaseEngines)('local auth repositories on $name', (engine) => {
	let database: SqlDatabase;
	let users: SqlLocalAuthUserRepository;
	let sessions: SqlLocalAuthSessionRepository;
	let apiTokens: SqlLocalAuthApiTokenRepository;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		users = new SqlLocalAuthUserRepository(database);
		sessions = new SqlLocalAuthSessionRepository(database);
		apiTokens = new SqlLocalAuthApiTokenRepository(database);
	});

	afterEach(async () => {
		await database.close();
	});

	describe('users', () => {
		it('round-trips a user and finds it by id and normalized email', async () => {
			const saved = user({ email: 'amir@example.com', systemRole: 'admin' });
			await users.save(saved);

			expect(await users.findById(saved.id)).toEqual(saved);
			expect(await users.findByEmail('  Amir@Example.COM ')).toEqual(saved);
		});

		it('omits the system role when none was stored', async () => {
			const saved = user();
			await users.save(saved);

			const found = await users.findById(saved.id);
			expect(found).not.toBeNull();
			expect(found).not.toHaveProperty('systemRole');
		});

		it('updates an existing user in place', async () => {
			const saved = user();
			await users.save(saved);
			await users.save({ ...saved, displayName: 'Renamed', status: 'disabled' });

			expect(await users.list()).toHaveLength(1);
			expect((await users.findById(saved.id))?.displayName).toBe('Renamed');
		});

		it('rejects a second user with the same email', async () => {
			await users.save(user({ email: 'same@example.com' }));

			await expect(users.save(user({ email: 'same@example.com' }))).rejects.toThrow(
				/email already exists/,
			);
		});

		it('lists users oldest first', async () => {
			const later = user({ createdAt: '2026-06-10T00:00:00.000Z' });
			const earlier = user({ createdAt: '2026-06-03T00:00:00.000Z' });
			await users.save(later);
			await users.save(earlier);

			expect((await users.list()).map((entry) => entry.id)).toEqual([earlier.id, later.id]);
		});
	});

	describe('sessions', () => {
		it('finds a session by token hash and lists a user newest first', async () => {
			const owner = user();
			await users.save(owner);
			const older = session(owner.id, { createdAt: '2026-06-02T00:00:00.000Z' });
			const newer = session(owner.id, { createdAt: '2026-06-05T00:00:00.000Z' });
			await sessions.save(older);
			await sessions.save(newer);

			expect(await sessions.findByTokenHash(older.tokenHash)).toEqual(older);
			expect((await sessions.listByUserId(owner.id)).map((entry) => entry.id)).toEqual([
				newer.id,
				older.id,
			]);
		});

		it('treats revoked and expired sessions as inactive and prunes only those', async () => {
			const owner = user();
			await users.save(owner);
			const active = session(owner.id);
			await sessions.save(active);
			await sessions.save(session(owner.id, { expiresAt: past }));
			await sessions.save(session(owner.id, { revokedAt: '2026-06-15T00:00:00.000Z' }));

			expect((await sessions.listActive(now)).map((entry) => entry.id)).toEqual([active.id]);
			expect(await sessions.countInactive(now)).toBe(2);
			expect(await sessions.deleteInactive(now)).toBe(2);
			expect(await sessions.listByUserId(owner.id)).toHaveLength(1);
		});

		it('revokes only the sessions that are still live for the user', async () => {
			const owner = user();
			const other = user();
			await users.save(owner);
			await users.save(other);
			await sessions.save(session(owner.id));
			await sessions.save(session(owner.id, { revokedAt: '2026-06-10T00:00:00.000Z' }));
			const untouched = session(other.id);
			await sessions.save(untouched);

			expect(await sessions.revokeByUserId(owner.id, now)).toBe(1);
			expect(await sessions.findById(untouched.id)).toEqual(untouched);
		});

		it('is removed together with its user', async () => {
			const owner = user();
			await users.save(owner);
			await sessions.save(session(owner.id));

			await database.run('DELETE FROM auth_users WHERE id = ?', [owner.id]);

			expect(await sessions.listByUserId(owner.id)).toEqual([]);
		});
	});

	describe('API tokens', () => {
		it('treats tokens without an expiry as active until revoked', async () => {
			const owner = user();
			await users.save(owner);
			const permanent = apiToken(owner.id);
			await apiTokens.save(permanent);
			await apiTokens.save(apiToken(owner.id, { expiresAt: past }));
			await apiTokens.save(apiToken(owner.id, { revokedAt: '2026-06-15T00:00:00.000Z' }));
			await apiTokens.save(apiToken(owner.id, { expiresAt: future }));

			expect((await apiTokens.listActive(now)).map((entry) => entry.id)).toContain(
				permanent.id,
			);
			expect(await apiTokens.listActive(now)).toHaveLength(2);
			expect(await apiTokens.countInactive(now)).toBe(2);
			expect(await apiTokens.deleteInactive(now)).toBe(2);
		});

		it('finds a token by hash and revokes live tokens for a user', async () => {
			const owner = user();
			await users.save(owner);
			const token = apiToken(owner.id);
			await apiTokens.save(token);

			expect(await apiTokens.findByTokenHash(token.tokenHash)).toEqual(token);
			expect(await apiTokens.revokeByUserId(owner.id, now)).toBe(1);
			expect((await apiTokens.findById(token.id))?.revokedAt).toBe(now);
		});
	});
});
