import type { AuditActorState } from '@/modules/audit-log/domain/types/audit-actor-state.interface';
import type { ProjectInvitationInviterState } from '@/modules/project-invitations/domain/types/project-invitation-inviter-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';

/** Stores identity snapshots on invitations and audit records without coupling to mutable user rows. */
export function toProjectInvitationInviter(
	actor: AuthenticatedActor,
): ProjectInvitationInviterState {
	return {
		userId: actor.userId,
		displayName: actor.displayName,
		email: actor.email,
	};
}

export function toAuditActor(actor: AuthenticatedActor): AuditActorState {
	return {
		type: 'user',
		id: actor.userId,
		displayName: actor.displayName,
	};
}
