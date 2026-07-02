import { Injectable } from '@nestjs/common';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { LocalAuthSessionRepository } from '../types/local-auth-repository.interface';
import type { LocalAuthSessionState } from '../types/local-auth-session-state.interface';

const collection = parseJsonStoreCollectionKey('auth-sessions');

/** Durable local-auth session repository. Sessions are token-hash addressed; raw tokens are never stored. */
@Injectable()
export class JsonFileLocalAuthSessionRepository implements LocalAuthSessionRepository {
	constructor(private readonly store: JsonFileStoreService) {}

	async findById(sessionId: EntityId): Promise<LocalAuthSessionState | null> {
		const sessions = await this.store.readCollection<LocalAuthSessionState>(collection);
		return sessions.find((session) => session.id === sessionId) ?? null;
	}

	async findByTokenHash(tokenHash: string): Promise<LocalAuthSessionState | null> {
		const sessions = await this.store.readCollection<LocalAuthSessionState>(collection);
		return sessions.find((session) => session.tokenHash === tokenHash) ?? null;
	}

	async listByUserId(userId: EntityId): Promise<readonly LocalAuthSessionState[]> {
		const sessions = await this.store.readCollection<LocalAuthSessionState>(collection);
		return sessions
			.filter((session) => session.userId === userId)
			.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
	}

	async listActive(now: string): Promise<readonly LocalAuthSessionState[]> {
		const sessions = await this.store.readCollection<LocalAuthSessionState>(collection);
		return sessions.filter((session) => isSessionActive(session, now));
	}

	async countInactive(now: string): Promise<number> {
		const sessions = await this.store.readCollection<LocalAuthSessionState>(collection);
		return sessions.filter((session) => !isSessionActive(session, now)).length;
	}

	async save(session: LocalAuthSessionState): Promise<void> {
		await this.store.mutateCollection<LocalAuthSessionState>(collection, (sessions) => {
			const withoutCurrent = sessions.filter(
				(existing) =>
					existing.id !== session.id && existing.tokenHash !== session.tokenHash,
			);
			return [...withoutCurrent, session].sort((left, right) =>
				left.createdAt.localeCompare(right.createdAt),
			);
		});
	}

	async revokeByUserId(userId: EntityId, revokedAt: string): Promise<number> {
		let changedCount = 0;
		await this.store.mutateCollection<LocalAuthSessionState>(collection, (sessions) =>
			sessions.map((session) => {
				if (session.userId !== userId || session.revokedAt !== null) return session;
				changedCount += 1;
				return { ...session, revokedAt, lastUsedAt: revokedAt };
			}),
		);
		return changedCount;
	}

	async deleteInactive(now: string): Promise<number> {
		let deletedCount = 0;
		await this.store.mutateCollection<LocalAuthSessionState>(collection, (sessions) => {
			const active = sessions.filter((session) => isSessionActive(session, now));
			deletedCount = sessions.length - active.length;
			return active;
		});
		return deletedCount;
	}
}
function isSessionActive(session: LocalAuthSessionState, now: string): boolean {
	return session.revokedAt === null && session.expiresAt > now;
}
