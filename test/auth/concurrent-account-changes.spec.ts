import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';
import type { SignUpPolicy } from '@/shared/application/types/sign-up-policy.interface';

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

/** Runs something else between a password being checked and the result being acted on. */
class InterruptibleHasher extends PasswordHasherService {
	meanwhile: (() => Promise<unknown>) | null = null;

	override async verifyPassword(candidate: string, salt: string, hash: string): Promise<boolean> {
		const matches = await super.verifyPassword(candidate, salt, hash);
		const interrupt = this.meanwhile;
		this.meanwhile = null;
		await interrupt?.();
		return matches;
	}
}

describe.each(databaseEngines)('concurrent account changes on $name', (engine) => {
	let database: SqlDatabase;
	let users: SqlLocalAuthUserRepository;
	let sessions: SqlLocalAuthSessionRepository;
	let service: LocalAuthService;
	let policy: SignUpPolicy;
	let passwordSignUp = true;
	let hasher: InterruptibleHasher;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
		users = new SqlLocalAuthUserRepository(database);
		sessions = new SqlLocalAuthSessionRepository(database);
		const env: Pick<EnvService, 'authSessionTtlSeconds'> = { authSessionTtlSeconds: 3600 };
		passwordSignUp = true;
		policy = {
			current: () => Promise.resolve({ password: passwordSignUp, external: true }),
		};
		service = new LocalAuthService(
			env as EnvService,
			(hasher = new InterruptibleHasher()),
			new SessionTokenService(),
			users,
			sessions,
			new SqlLocalAuthApiTokenRepository(database),
			new FixedClock(new Date('2026-06-26T12:00:00.000Z')),
			createTransactionManager(database),
			policy,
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

	it('lets only one of two simultaneous first registrations in when closed', async () => {
		passwordSignUp = false;

		const results = await Promise.allSettled([
			register('first@example.com'),
			register('second@example.com'),
		]);

		expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
		expect((await users.list()).map((user) => user.systemRole)).toEqual(['admin']);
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

	/** An administrator and a member, with the member's actor. */
	const administratorAndMember = async () => {
		const first = await register('first@example.com');
		const second = await register('second@example.com');
		const admin = await service.resolveBearerToken(first.accessToken);
		const member = await service.resolveBearerToken(second.accessToken);
		if (admin === null || member === null) throw new Error('Expected both to be signed in.');
		return { admin, member, userId: second.user.id };
	};

	it('does not reactivate an account deactivated while its password is being changed', async () => {
		const { admin, member, userId } = await administratorAndMember();
		hasher.meanwhile = () =>
			service.updateUserAdministration({ actor: admin, userId, status: 'disabled' });

		await expect(
			service.changeCurrentPassword(member, {
				currentPassword: password,
				newPassword: 'another-long-password',
			}),
		).rejects.toThrow();

		expect((await users.findById(userId))?.status).toBe('disabled');
	});

	it('opens no session with a password that was reset while it was being checked', async () => {
		const { userId } = await administratorAndMember();
		hasher.meanwhile = () => service.resetPassword(userId, 'reset-by-an-administrator');

		await expect(service.login({ email: 'second@example.com', password })).rejects.toThrow();
	});

	it('spends the same work on an unknown address as on a wrong password', async () => {
		await register('first@example.com');
		let checks = 0;
		const attempt = async (email: string) => {
			hasher.meanwhile = () => Promise.resolve((checks += 1));
			await expect(service.login({ email, password: 'not-the-password' })).rejects.toThrow();
		};

		await attempt('first@example.com');
		await attempt('nobody@example.com');

		expect(checks).toBe(2);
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
