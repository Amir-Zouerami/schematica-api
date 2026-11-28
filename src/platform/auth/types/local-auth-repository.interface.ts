import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { LocalAuthApiTokenState } from './local-auth-api-token-state.interface';
import type { LocalAuthSessionState } from './local-auth-session-state.interface';
import type { LocalAuthUserState } from './local-auth-user-state.interface';

export interface LocalAuthUserRepository {
	findById(userId: EntityId): Promise<LocalAuthUserState | null>;
	findByEmail(email: string): Promise<LocalAuthUserState | null>;
	list(): Promise<readonly LocalAuthUserState[]>;
	/** Whether any account exists at all. */
	hasAny(): Promise<boolean>;
	save(user: LocalAuthUserState): Promise<void>;
	recordLogin(userId: EntityId, loggedInAt: string): Promise<void>;
}

export interface LocalAuthSessionRepository {
	findById(sessionId: EntityId): Promise<LocalAuthSessionState | null>;
	findByTokenHash(tokenHash: string): Promise<LocalAuthSessionState | null>;
	listByUserId(userId: EntityId): Promise<readonly LocalAuthSessionState[]>;
	listActive(now: string): Promise<readonly LocalAuthSessionState[]>;
	countInactive(now: string): Promise<number>;
	save(session: LocalAuthSessionState): Promise<void>;
	/** Updates only the last use, so it can never undo a concurrent revocation. */
	touch(sessionId: EntityId, usedAt: string): Promise<void>;
	revokeByUserId(userId: EntityId, revokedAt: string): Promise<number>;
	deleteInactive(now: string): Promise<number>;
}

export interface LocalAuthApiTokenRepository {
	findById(apiTokenId: EntityId): Promise<LocalAuthApiTokenState | null>;
	findByTokenHash(tokenHash: string): Promise<LocalAuthApiTokenState | null>;
	listByUserId(userId: EntityId): Promise<readonly LocalAuthApiTokenState[]>;
	listActive(now: string): Promise<readonly LocalAuthApiTokenState[]>;
	countInactive(now: string): Promise<number>;
	save(apiToken: LocalAuthApiTokenState): Promise<void>;
	/** Updates only the last use, so it can never undo a concurrent revocation. */
	touch(apiTokenId: EntityId, usedAt: string): Promise<void>;
	revokeByUserId(userId: EntityId, revokedAt: string): Promise<number>;
	deleteInactive(now: string): Promise<number>;
}
