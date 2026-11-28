import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { CollaborationActorState } from './collaboration-actor-state.interface';
import type { CollaborationResourceState } from './collaboration-resource-state.interface';

/** The latest heartbeat of someone present in a project. */
export interface CollaborationPresenceState {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly actor: CollaborationActorState;
	readonly status: 'viewing' | 'editing' | 'idle';
	readonly resource: CollaborationResourceState | null;
	readonly clientId: string | null;
	readonly connectionId: string | null;
	readonly lastSeenAt: Date;
	readonly expiresAt: Date;
}
