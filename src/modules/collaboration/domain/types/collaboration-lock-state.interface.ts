import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { CollaborationActorState } from './collaboration-actor-state.interface';
import type { CollaborationResourceState } from './collaboration-resource-state.interface';

/** Ephemeral optimistic edit lock for one project resource. */
export interface CollaborationLockState {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly resource: CollaborationResourceState;
	readonly owner: CollaborationActorState;
	readonly reason: string | null;
	readonly clientId: string | null;
	readonly createdAt: Date;
	readonly renewedAt: Date;
	readonly expiresAt: Date;
}
