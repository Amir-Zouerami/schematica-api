import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { CollaborationActorState } from '@/modules/collaboration/domain/types/collaboration-actor-state.interface';

/** Captures only stable, non-secret identity fields in live collaboration state. */
export function toCollaborationActorState(actor: AuthenticatedActor): CollaborationActorState {
	return {
		userId: actor.userId,
		displayName: actor.displayName,
		email: actor.email,
	};
}
