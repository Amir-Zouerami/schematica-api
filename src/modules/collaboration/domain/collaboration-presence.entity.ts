import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { CollaborationActorState } from './types/collaboration-actor-state.interface';
import type { CollaborationPresenceState } from './types/collaboration-presence-state.interface';
import type { CollaborationResourceState } from './types/collaboration-resource-state.interface';

/** Project presence aggregate. It represents the latest client heartbeat, not durable history. */
export class CollaborationPresence {
	private constructor(private state: CollaborationPresenceState) {}

	static create(input: {
		readonly id: EntityId;
		readonly projectId: EntityId;
		readonly actor: CollaborationActorState;
		readonly status: CollaborationPresenceState['status'];
		readonly resource: CollaborationResourceState | null;
		readonly clientId?: string | null;
		readonly connectionId?: string | null;
		readonly now: Date;
		readonly expiresAt: Date;
	}): CollaborationPresence {
		return new CollaborationPresence({
			id: input.id,
			projectId: input.projectId,
			actor: input.actor,
			status: input.status,
			resource: input.resource,
			clientId: input.clientId ?? null,
			connectionId: input.connectionId ?? null,
			lastSeenAt: input.now,
			expiresAt: input.expiresAt,
		});
	}

	static rehydrate(state: CollaborationPresenceState): CollaborationPresence {
		return new CollaborationPresence({ ...state });
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get userId(): EntityId {
		return this.state.actor.userId;
	}

	get expiresAt(): Date {
		return this.state.expiresAt;
	}

	isExpired(now: Date): boolean {
		return this.state.expiresAt.getTime() <= now.getTime();
	}

	refresh(input: {
		readonly actor: CollaborationActorState;
		readonly status: CollaborationPresenceState['status'];
		readonly resource: CollaborationResourceState | null;
		readonly clientId?: string | null;
		readonly connectionId?: string | null;
		readonly now: Date;
		readonly expiresAt: Date;
	}): void {
		this.state = {
			...this.state,
			actor: input.actor,
			status: input.status,
			resource: input.resource,
			clientId: input.clientId ?? null,
			connectionId: input.connectionId ?? null,
			lastSeenAt: input.now,
			expiresAt: input.expiresAt,
		};
	}

	toState(): CollaborationPresenceState {
		return { ...this.state };
	}
}
