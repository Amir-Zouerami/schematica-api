import { describe, expect, it } from 'vitest';

import type { LocalAuthApiTokenState } from '@/platform/auth/types/local-auth-api-token-state.interface';
import type {
	LocalAuthApiTokenRepository,
	LocalAuthSessionRepository,
	LocalAuthUserRepository,
} from '@/platform/auth/types/local-auth-repository.interface';
import type { LocalAuthSessionState } from '@/platform/auth/types/local-auth-session-state.interface';
import type { LocalAuthUserState } from '@/platform/auth/types/local-auth-user-state.interface';
import type { EnvService } from '@/platform/config/env.service';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

import {
	PasswordHasherService,
	type PasswordHashResult,
} from '@/platform/auth/crypto/password-hasher.service';
import { SessionTokenService } from '@/platform/auth/crypto/session-token.service';
import { LocalAuthService } from '@/platform/auth/local-auth.service';
import { createEntityId } from '@/shared/domain/entity-id';

import { FixedClock } from '../fixtures/fixed-clock';
import { passthroughTransactions } from '../fixtures/passthrough-transaction-manager.fixture';
import { openSignUpPolicy } from '../fixtures/sign-up-policy.fixture';

const userId = createEntityId();

/** Account management keeps profile edits lightweight while password changes invalidate credentials. */
describe('LocalAuthService account management', () => {
	it('updates the current user display name without touching credential material', async () => {
		const users = new MemoryUserRepository([activeUser()]);
		const service = createService(
			users,
			new MemorySessionRepository(),
			new MemoryApiTokenRepository(),
		);

		const updated = await service.updateCurrentUser(actor(), { displayName: '  امیر جدید  ' });

		expect(updated.displayName).toBe('امیر جدید');
		expect(users.records[0]?.passwordHash).toBe('hash:current-password');
	});

	it('changes password after verifying the current password and revokes bearer credentials', async () => {
		const users = new MemoryUserRepository([activeUser()]);
		const sessions = new MemorySessionRepository([
			session(userId, null),
			session(userId, null),
			session(createEntityId(), null),
		]);
		const apiTokens = new MemoryApiTokenRepository([
			apiToken(userId, null),
			apiToken(userId, '2026-06-01T00:00:00.000Z'),
			apiToken(createEntityId(), null),
		]);
		const service = createService(users, sessions, apiTokens);

		const result = await service.changeCurrentPassword(actor(), {
			currentPassword: 'current-password',
			newPassword: 'new-password-strong',
		});

		expect(result).toEqual({ sessionsRevoked: 2, apiTokensRevoked: 1 });
		expect(users.records[0]?.passwordHash).toBe('hash:new-password-strong');
		expect(
			sessions.records.filter((item) => item.userId === userId && item.revokedAt !== null),
		).toHaveLength(2);
		expect(
			apiTokens.records.filter((item) => item.userId === userId && item.revokedAt !== null),
		).toHaveLength(2);
	});

	it('reports a wrong current password as invalid input, not as a lost session', async () => {
		const service = createService(
			new MemoryUserRepository([activeUser()]),
			new MemorySessionRepository(),
			new MemoryApiTokenRepository(),
		);

		await expect(
			service.changeCurrentPassword(actor(), {
				currentPassword: 'wrong-password',
				newPassword: 'new-password-strong',
			}),
		).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
	});

	it('prunes inactive sessions and API tokens together for production maintenance', async () => {
		const users = new MemoryUserRepository([activeUser()]);
		const sessions = new MemorySessionRepository([
			{ ...session(userId, null), expiresAt: '2026-07-20T00:00:00.000Z' },
			{ ...session(userId, null), expiresAt: '2026-06-01T00:00:00.000Z' },
			session(userId, '2026-06-15T00:00:00.000Z'),
		]);
		const apiTokens = new MemoryApiTokenRepository([
			apiToken(userId, null),
			{ ...apiToken(userId, null), expiresAt: '2026-06-01T00:00:00.000Z' },
			apiToken(userId, '2026-06-15T00:00:00.000Z'),
		]);
		const service = createService(users, sessions, apiTokens);

		const result = await service.pruneInactiveCredentials();

		expect(result).toEqual({
			deletedCount: 4,
			sessionsDeletedCount: 2,
			apiTokensDeletedCount: 2,
		});
		expect(sessions.records).toHaveLength(1);
		expect(apiTokens.records).toHaveLength(1);
	});
});

function createService(
	users: LocalAuthUserRepository,
	sessions: LocalAuthSessionRepository,
	apiTokens: LocalAuthApiTokenRepository,
): LocalAuthService {
	return new LocalAuthService(
		{
			authMode: 'development',
			authAllowDevelopmentHeaders: true,
			authSessionTtlSeconds: 1209600,
		} as EnvService,
		new DeterministicPasswordHasher(),
		new SessionTokenService(),
		users,
		sessions,
		apiTokens,
		new FixedClock(new Date('2026-06-26T12:00:00.000Z')),
		passthroughTransactions,
		openSignUpPolicy,
	);
}

function actor() {
	return {
		userId,
		displayName: 'امیر',
		email: 'amir@example.com',
		systemRole: 'member' as const,
		source: 'local-session' as const,
	};
}

function activeUser(): LocalAuthUserState {
	return {
		id: userId,
		email: 'amir@example.com',
		displayName: 'امیر',
		passwordHash: 'hash:current-password',
		passwordSalt: 'salt',
		status: 'active',
		systemRole: 'member',
		createdAt: '2026-06-26T10:00:00.000Z',
		updatedAt: '2026-06-26T10:00:00.000Z',
		lastLoginAt: null,
	};
}

function session(user: EntityId, revokedAt: string | null): LocalAuthSessionState {
	return {
		id: createEntityId(),
		userId: user,
		tokenHash: createEntityId(),
		createdAt: '2026-06-20T00:00:00.000Z',
		expiresAt: '2026-07-20T00:00:00.000Z',
		lastUsedAt: '2026-06-20T00:00:00.000Z',
		revokedAt,
	};
}

function apiToken(user: EntityId, revokedAt: string | null): LocalAuthApiTokenState {
	return {
		id: createEntityId(),
		userId: user,
		name: 'CLI',
		tokenHash: createEntityId(),
		createdAt: '2026-06-20T00:00:00.000Z',
		expiresAt: null,
		lastUsedAt: null,
		revokedAt,
	};
}

class DeterministicPasswordHasher extends PasswordHasherService {
	override async hashPassword(password: string): Promise<PasswordHashResult> {
		return { hash: `hash:${password}`, salt: 'salt' };
	}

	override async verifyPassword(
		password: string,
		_salt: string,
		expectedHash: string,
	): Promise<boolean> {
		return expectedHash === `hash:${password}`;
	}
}

class MemoryUserRepository implements LocalAuthUserRepository {
	readonly records: LocalAuthUserState[];

	constructor(users: readonly LocalAuthUserState[]) {
		this.records = [...users];
	}

	async findById(selectedUserId: EntityId): Promise<LocalAuthUserState | null> {
		return this.records.find((user) => user.id === selectedUserId) ?? null;
	}

	async findByEmail(email: string): Promise<LocalAuthUserState | null> {
		return this.records.find((user) => user.email === email) ?? null;
	}

	async list(): Promise<readonly LocalAuthUserState[]> {
		return this.records;
	}

	async hasAny(): Promise<boolean> {
		return this.records.length > 0;
	}

	async recordLogin(): Promise<void> {}

	async save(user: LocalAuthUserState): Promise<void> {
		const index = this.records.findIndex((item) => item.id === user.id);
		if (index === -1) {
			this.records.push(user);
			return;
		}
		this.records[index] = user;
	}
}

class MemorySessionRepository implements LocalAuthSessionRepository {
	readonly records: LocalAuthSessionState[];

	constructor(sessions: readonly LocalAuthSessionState[] = []) {
		this.records = [...sessions];
	}

	async findById(sessionId: EntityId): Promise<LocalAuthSessionState | null> {
		return this.records.find((sessionItem) => sessionItem.id === sessionId) ?? null;
	}

	async findByTokenHash(tokenHash: string): Promise<LocalAuthSessionState | null> {
		return this.records.find((sessionItem) => sessionItem.tokenHash === tokenHash) ?? null;
	}

	async listByUserId(selectedUserId: EntityId): Promise<readonly LocalAuthSessionState[]> {
		return this.records.filter((sessionItem) => sessionItem.userId === selectedUserId);
	}

	async listActive(now: string): Promise<readonly LocalAuthSessionState[]> {
		return this.records.filter((sessionItem) => isSessionActive(sessionItem, now));
	}

	async countInactive(now: string): Promise<number> {
		return this.records.filter((sessionItem) => !isSessionActive(sessionItem, now)).length;
	}

	async touch(): Promise<void> {}

	async save(sessionItem: LocalAuthSessionState): Promise<void> {
		const index = this.records.findIndex((item) => item.id === sessionItem.id);
		if (index === -1) {
			this.records.push(sessionItem);
			return;
		}
		this.records[index] = sessionItem;
	}

	async revokeByUserId(selectedUserId: EntityId, revokedAt: string): Promise<number> {
		let revokedCount = 0;
		for (let index = 0; index < this.records.length; index += 1) {
			const sessionItem = this.records[index];
			if (sessionItem === undefined) continue;
			if (sessionItem.userId === selectedUserId && sessionItem.revokedAt === null) {
				this.records[index] = { ...sessionItem, revokedAt };
				revokedCount += 1;
			}
		}
		return revokedCount;
	}

	async deleteInactive(now: string): Promise<number> {
		const before = this.records.length;
		for (let index = this.records.length - 1; index >= 0; index -= 1) {
			const sessionItem = this.records[index];
			if (sessionItem !== undefined && !isSessionActive(sessionItem, now)) {
				this.records.splice(index, 1);
			}
		}
		return before - this.records.length;
	}
}

class MemoryApiTokenRepository implements LocalAuthApiTokenRepository {
	readonly records: LocalAuthApiTokenState[];

	constructor(apiTokens: readonly LocalAuthApiTokenState[] = []) {
		this.records = [...apiTokens];
	}

	async findById(apiTokenId: EntityId): Promise<LocalAuthApiTokenState | null> {
		return this.records.find((token) => token.id === apiTokenId) ?? null;
	}

	async findByTokenHash(tokenHash: string): Promise<LocalAuthApiTokenState | null> {
		return this.records.find((token) => token.tokenHash === tokenHash) ?? null;
	}

	async listByUserId(selectedUserId: EntityId): Promise<readonly LocalAuthApiTokenState[]> {
		return this.records.filter((token) => token.userId === selectedUserId);
	}

	async listActive(now: string): Promise<readonly LocalAuthApiTokenState[]> {
		return this.records.filter((token) => isApiTokenActive(token, now));
	}

	async countInactive(now: string): Promise<number> {
		return this.records.filter((token) => !isApiTokenActive(token, now)).length;
	}

	async touch(): Promise<void> {}

	async save(apiTokenItem: LocalAuthApiTokenState): Promise<void> {
		const index = this.records.findIndex((item) => item.id === apiTokenItem.id);
		if (index === -1) {
			this.records.push(apiTokenItem);
			return;
		}
		this.records[index] = apiTokenItem;
	}

	async revokeByUserId(selectedUserId: EntityId, revokedAt: string): Promise<number> {
		let revokedCount = 0;
		for (let index = 0; index < this.records.length; index += 1) {
			const token = this.records[index];
			if (token === undefined) continue;
			if (token.userId === selectedUserId && token.revokedAt === null) {
				this.records[index] = { ...token, revokedAt };
				revokedCount += 1;
			}
		}
		return revokedCount;
	}

	async deleteInactive(now: string): Promise<number> {
		const before = this.records.length;
		for (let index = this.records.length - 1; index >= 0; index -= 1) {
			const token = this.records[index];
			if (token !== undefined && !isApiTokenActive(token, now)) {
				this.records.splice(index, 1);
			}
		}
		return before - this.records.length;
	}
}

function isSessionActive(sessionItem: LocalAuthSessionState, now: string): boolean {
	return sessionItem.revokedAt === null && sessionItem.expiresAt > now;
}

function isApiTokenActive(token: LocalAuthApiTokenState, now: string): boolean {
	return token.revokedAt === null && (token.expiresAt === null || token.expiresAt > now);
}
