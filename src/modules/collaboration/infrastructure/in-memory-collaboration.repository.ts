import { Injectable } from '@nestjs/common';

import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { CollaborationRepository } from '../application/types/collaboration-repository.interface';
import type { CollaborationLockState } from '../domain/types/collaboration-lock-state.interface';
import type { CollaborationPresenceState } from '../domain/types/collaboration-presence-state.interface';

import { CollaborationLock } from '../domain/collaboration-lock.entity';
import { CollaborationPresence } from '../domain/collaboration-presence.entity';

/**
 * Ephemeral collaboration repository. Live locks and presence intentionally do not survive restarts;
 * durable revision and audit history already preserve the actual document changes.
 */
@Injectable()
export class InMemoryCollaborationRepository implements CollaborationRepository {
	private readonly presences = new Map<string, CollaborationPresenceState>();
	private readonly locks = new Map<string, CollaborationLockState>();

	async savePresence(presence: CollaborationPresence): Promise<void> {
		const state = presence.toState();
		this.presences.set(presenceKey(state.projectId, state.actor.userId), state);
	}

	async removePresence(projectId: EntityId, userId: EntityId): Promise<void> {
		this.presences.delete(presenceKey(projectId, userId));
	}

	async listPresence(projectId: EntityId): Promise<readonly CollaborationPresence[]> {
		return [...this.presences.values()]
			.filter((presence) => presence.projectId === projectId)
			.sort((left, right) => left.lastSeenAt.getTime() - right.lastSeenAt.getTime())
			.map((presence) => CollaborationPresence.rehydrate(presence));
	}

	async saveLock(lock: CollaborationLock): Promise<void> {
		const state = lock.toState();
		this.locks.set(lockKey(state.projectId, state.id), state);
	}

	async findLockById(projectId: EntityId, lockId: EntityId): Promise<CollaborationLock | null> {
		const state = this.locks.get(lockKey(projectId, lockId));
		return state === undefined ? null : CollaborationLock.rehydrate(state);
	}

	async findLockByResourceKey(
		projectId: EntityId,
		resourceKey: string,
	): Promise<CollaborationLock | null> {
		const state = [...this.locks.values()].find(
			(lock) => lock.projectId === projectId && lock.resource.key === resourceKey,
		);
		return state === undefined ? null : CollaborationLock.rehydrate(state);
	}

	async listLocks(projectId: EntityId): Promise<readonly CollaborationLock[]> {
		return [...this.locks.values()]
			.filter((lock) => lock.projectId === projectId)
			.sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime())
			.map((lock) => CollaborationLock.rehydrate(lock));
	}

	async deleteLock(projectId: EntityId, lockId: EntityId): Promise<void> {
		this.locks.delete(lockKey(projectId, lockId));
	}

	async deleteProjectState(projectId: EntityId): Promise<void> {
		for (const [key, presence] of this.presences.entries()) {
			if (presence.projectId === projectId) this.presences.delete(key);
		}
		for (const [key, lock] of this.locks.entries()) {
			if (lock.projectId === projectId) this.locks.delete(key);
		}
	}

	async deleteExpired(now: Date): Promise<number> {
		let removed = 0;
		for (const [key, presence] of this.presences.entries()) {
			if (presence.expiresAt.getTime() <= now.getTime()) {
				this.presences.delete(key);
				removed += 1;
			}
		}
		for (const [key, lock] of this.locks.entries()) {
			if (lock.expiresAt.getTime() <= now.getTime()) {
				this.locks.delete(key);
				removed += 1;
			}
		}
		return removed;
	}

	async countActive(now: Date): Promise<{ readonly presences: number; readonly locks: number }> {
		await this.deleteExpired(now);
		return {
			presences: this.presences.size,
			locks: this.locks.size,
		};
	}
}

function presenceKey(projectId: EntityId, userId: EntityId): string {
	return `${projectId}:${userId}`;
}

function lockKey(projectId: EntityId, lockId: EntityId): string {
	return `${projectId}:${lockId}`;
}
