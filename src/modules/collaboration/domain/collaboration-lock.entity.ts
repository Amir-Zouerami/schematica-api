import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { CollaborationActorState } from './types/collaboration-actor-state.interface';
import type { CollaborationLockState } from './types/collaboration-lock-state.interface';
import type { CollaborationResourceState } from './types/collaboration-resource-state.interface';

/** Ephemeral resource lock. It is intentionally short-lived and renewable by the owning actor. */
export class CollaborationLock {
	private constructor(private state: CollaborationLockState) {}

	static create(input: {
		readonly id: EntityId;
		readonly projectId: EntityId;
		readonly resource: CollaborationResourceState;
		readonly owner: CollaborationActorState;
		readonly reason?: string | null;
		readonly clientId?: string | null;
		readonly now: Date;
		readonly expiresAt: Date;
	}): CollaborationLock {
		return new CollaborationLock({
			id: input.id,
			projectId: input.projectId,
			resource: input.resource,
			owner: input.owner,
			reason: normalizeReason(input.reason ?? null),
			clientId: normalizeReason(input.clientId ?? null),
			createdAt: input.now,
			renewedAt: input.now,
			expiresAt: input.expiresAt,
		});
	}

	static rehydrate(state: CollaborationLockState): CollaborationLock {
		return new CollaborationLock({ ...state });
	}

	get id(): EntityId {
		return this.state.id;
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get resourceKey(): string {
		return this.state.resource.key;
	}

	get ownerUserId(): EntityId {
		return this.state.owner.userId;
	}

	get expiresAt(): Date {
		return this.state.expiresAt;
	}

	isExpired(now: Date): boolean {
		return this.state.expiresAt.getTime() <= now.getTime();
	}

	isOwnedBy(userId: EntityId): boolean {
		return this.state.owner.userId === userId;
	}

	renew(input: {
		readonly now: Date;
		readonly expiresAt: Date;
		readonly reason?: string | null;
		readonly clientId?: string | null;
	}): void {
		this.state = {
			...this.state,
			reason: normalizeReason(input.reason ?? this.state.reason),
			clientId: normalizeReason(input.clientId ?? this.state.clientId),
			renewedAt: input.now,
			expiresAt: input.expiresAt,
		};
	}

	toState(): CollaborationLockState {
		return { ...this.state };
	}
}

function normalizeReason(value: string | null): string | null {
	if (value === null) return null;
	const normalized = value.trim();
	return normalized.length === 0 ? null : normalized;
}
