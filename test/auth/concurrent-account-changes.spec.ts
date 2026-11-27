import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { PasswordHasherService } from '@/platform/auth/crypto/password-hasher.service';
import { SessionTokenService } from '@/platform/auth/crypto/session-token.service';
import { LocalAuthService } from '@/platform/auth/local-auth.service';
import { SqlLocalAuthApiTokenRepository } from '@/platform/auth/repositories/sql-local-auth-api-token.repository';
import { SqlLocalAuthSessionRepository } from '@/platform/auth/repositories/sql-local-auth-session.repository';
import { SqlLocalAuthUserRepository } from '@/platform/auth/repositories/sql-local-auth-user.repository';

import { createMigratedDatabase, databaseEngines } from '../database/engines';
import { FixedClock } from '../fixtures/fixed-clock';
import { createTransactionManager } from '../fixtures/sql-transaction-manager.fixture';

const password = 'a-long-enough-password';

describe.each(databaseEngines)('concurrent account changes on $name', (engine) => {
	let database: SqlDatabase;
	let users: SqlLocalAuthUserRepository;
	let sessions: SqlLocalAuthSessionRepository;
	let service: LocalAuthService;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		users = new SqlLocalAuthUserRepository(database);
		sessions = new SqlLocalAuthSessionRepository(database);
		const env: Pick<EnvService, 'authSessionTtlSeconds'> = { authSessionTtlSeconds: 3600 };
		service = new LocalAuthService(
			env as EnvService,
			new PasswordHasherService(),
			new SessionTokenService(),
			users,
			sessions,
			new SqlLocalAuthApiTokenRepository(database),
			new FixedClock(new Date('2026-06-26T12:00:00.000Z')),
			createTransactionManager(database),
		);
	});

	afterEach(async () => {
		await database.close();
	});

	const register = (email: string) => service.register({ email, displayName: email, password });

	it('makes only one of two simultaneous first accounts an administrator', async () => {
		await Promise.all([register('first@example.com'), register('second@example.com')]);

		const roles = (await users.list()).map((user) => user.systemRole).sort();
		expect(roles).toEqual(['admin', 'member']);
	});

	it('keeps an administrator when two administrators demote each other', async () => {
		const first = await register('first@example.com');
		const second = await register('second@example.com');
		const actor = await service.resolveBearerToken(first.accessToken);
		if (actor === null) throw new Error('Expected the first account to be signed in.');
		await service.updateUserAdministration({
			actor,
			userId: second.user.id,
			systemRole: 'admin',
		});

		await Promise.allSettled(
			[first, second].map((account) =>
				service.updateUserAdministration({
					actor,
					userId: account.user.id,
					systemRole: 'member',
				}),
			),
		);

		const admins = (await users.list()).filter((user) => user.systemRole === 'admin');
		expect(admins).toHaveLength(1);
	});

	it('does not revive a session that is signed out while it is being used', async () => {
		const account = await register('first@example.com');

		await Promise.all([
			service.resolveBearerToken(account.accessToken),
			service.revokeBearerToken(account.accessToken),
		]);

		expect(await service.resolveBearerToken(account.accessToken)).toBeNull();
	});
});
