import type { CollaborationLock } from '@/modules/collaboration/domain/collaboration-lock.entity';
import type { CollaborationPresence } from '@/modules/collaboration/domain/collaboration-presence.entity';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Repository for live collaboration state: who is where, and which resources are locked. */
export interface CollaborationRepository {
	savePresence(presence: CollaborationPresence): Promise<void>;
	removePresence(projectId: EntityId, userId: EntityId): Promise<void>;
	listPresence(projectId: EntityId): Promise<readonly CollaborationPresence[]>;
	saveLock(lock: CollaborationLock): Promise<void>;
	findLockById(projectId: EntityId, lockId: EntityId): Promise<CollaborationLock | null>;
	findLockByResourceKey(
		projectId: EntityId,
		resourceKey: string,
	): Promise<CollaborationLock | null>;
	listLocks(projectId: EntityId): Promise<readonly CollaborationLock[]>;
	deleteLock(projectId: EntityId, lockId: EntityId): Promise<void>;
	deleteProjectState(projectId: EntityId): Promise<void>;
	deleteExpired(now: Date): Promise<number>;
	countActive(now: Date): Promise<{ readonly presences: number; readonly locks: number }>;
}
