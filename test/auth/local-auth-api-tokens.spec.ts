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

import { PasswordHasherService } from '@/platform/auth/crypto/password-hasher.service';
import { SessionTokenService } from '@/platform/auth/crypto/session-token.service';
import { LocalAuthService } from '@/platform/auth/local-auth.service';
import { createEntityId } from '@/shared/domain/entity-id';

import { FixedClock } from '../fixtures/fixed-clock';
import { passthroughTransactions } from '../fixtures/passthrough-transaction-manager.fixture';
import { openSignUpPolicy } from '../fixtures/sign-up-policy.fixture';

const userId = createEntityId();

/** API tokens must authenticate automation without storing or returning token material after creation. */
describe('LocalAuthService API tokens', () => {
	it('issues, resolves, lists, and revokes a personal API token', async () => {
		const users = new MemoryUserRepository([activeUser()]);
		const apiTokens = new MemoryApiTokenRepository();
		const service = createService(users, new MemorySessionRepository(), apiTokens);

		const created = await service.createApiToken(actor(), { name: ' انتشار خودکار ' });

		expect(created.accessToken.startsWith('schematica_pat_')).toBe(true);
		expect(apiTokens.records[0]?.tokenHash).not.toBe(created.accessToken);
		expect(created.apiToken.name).toBe('انتشار خودکار');

		const resolved = await service.resolveBearerToken(created.accessToken);
		expect(resolved?.source).toBe('local-api-token');
		expect(resolved?.userId).toBe(userId);
		expect(apiTokens.records[0]?.lastUsedAt).not.toBeNull();

		const listed = await service.listApiTokens(actor());
		expect(listed).toHaveLength(1);
		expect(listed[0]?.active).toBe(true);

		const revoked = await service.revokeApiToken(actor(), created.apiToken.id);
		expect(revoked.active).toBe(false);
		expect(await service.resolveBearerToken(created.accessToken)).toBeNull();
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
		new PasswordHasherService(),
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
		passwordHash: 'hash',
		passwordSalt: 'salt',
		status: 'active',
		systemRole: 'member',
		createdAt: '2026-06-26T10:00:00.000Z',
		updatedAt: '2026-06-26T10:00:00.000Z',
		lastLoginAt: null,
	};
}

class MemoryUserRepository implements LocalAuthUserRepository {
	constructor(private readonly users: readonly LocalAuthUserState[]) {}

	async findById(selectedUserId: EntityId): Promise<LocalAuthUserState | null> {
		return this.users.find((user) => user.id === selectedUserId) ?? null;
	}

	async findByEmail(email: string): Promise<LocalAuthUserState | null> {
		return this.users.find((user) => user.email === email) ?? null;
	}

	async list(): Promise<readonly LocalAuthUserState[]> {
		return this.users;
	}

	async hasAny(): Promise<boolean> {
		return this.users.length > 0;
	}

	async recordLogin(): Promise<void> {}

	async save(): Promise<void> {}
}

class MemorySessionRepository implements LocalAuthSessionRepository {
	async findById(): Promise<LocalAuthSessionState | null> {
		return null;
	}

	async findByTokenHash(): Promise<LocalAuthSessionState | null> {
		return null;
	}

	async listByUserId(): Promise<readonly LocalAuthSessionState[]> {
		return [];
	}

	async listActive(): Promise<readonly LocalAuthSessionState[]> {
		return [];
	}

	async countInactive(): Promise<number> {
		return 0;
	}

	async touch(): Promise<void> {}

	async save(): Promise<void> {}

	async revokeByUserId(): Promise<number> {
		return 0;
	}

	async deleteInactive(): Promise<number> {
		return 0;
	}
}

class MemoryApiTokenRepository implements LocalAuthApiTokenRepository {
	readonly records: LocalAuthApiTokenState[] = [];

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
		return this.records.filter(
			(token) =>
				token.revokedAt === null && (token.expiresAt === null || token.expiresAt > now),
		);
	}

	async countInactive(now: string): Promise<number> {
		return this.records.filter(
			(token) =>
				token.revokedAt !== null || (token.expiresAt !== null && token.expiresAt <= now),
		).length;
	}

	async touch(apiTokenId: EntityId, usedAt: string): Promise<void> {
		const apiToken = await this.findById(apiTokenId);
		if (apiToken !== null) await this.save({ ...apiToken, lastUsedAt: usedAt });
	}

	async save(apiToken: LocalAuthApiTokenState): Promise<void> {
		const index = this.records.findIndex((token) => token.id === apiToken.id);
		if (index === -1) {
			this.records.push(apiToken);
			return;
		}
		this.records[index] = apiToken;
	}

	async revokeByUserId(): Promise<number> {
		return 0;
	}

	async deleteInactive(): Promise<number> {
		return 0;
	}
}
