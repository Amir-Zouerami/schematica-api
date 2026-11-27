import type { ProjectInvitationInviterState } from '@/modules/project-invitations/domain/types/project-invitation-inviter-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

/** Stores an identity snapshot on invitations without coupling to mutable user rows. */
export function toProjectInvitationInviter(
	actor: AuthenticatedActor,
): ProjectInvitationInviterState {
	return {
		userId: actor.userId,
		displayName: actor.displayName,
		email: actor.email,
	};
}
