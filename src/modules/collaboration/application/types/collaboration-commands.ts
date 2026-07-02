import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { CollaborationPresenceState } from '@/modules/collaboration/domain/types/collaboration-presence-state.interface';
import type { CollaborationResourceState } from '@/modules/collaboration/domain/types/collaboration-resource-state.interface';

export interface GetCollaborationStateQuery {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
}

export interface HeartbeatPresenceCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly status: CollaborationPresenceState['status'];
	readonly resource: CollaborationResourceState | null;
	readonly clientId?: string | null;
	readonly connectionId?: string | null;
}

export interface LeavePresenceCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
}

export interface AcquireCollaborationLockCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly resource: CollaborationResourceState;
	readonly reason?: string | null;
	readonly clientId?: string | null;
}

export interface RenewCollaborationLockCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly lockId: EntityId;
	readonly reason?: string | null;
	readonly clientId?: string | null;
}

export interface ReleaseCollaborationLockCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly lockId: EntityId;
}
