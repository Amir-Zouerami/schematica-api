import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Query for the operation editor sidebar. Actor is included so read access is enforced in the same
 * use-case regardless of whether the caller is REST, WebSocket, or a future background projection.
 */
export interface ListApiOperationsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
