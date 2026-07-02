import type { ProjectInvitationReadModel } from './types/project-invitation-read-model.interface';
import type { ProjectInvitation } from '../domain/project-invitation.entity';

export function toProjectInvitationReadModel(
	invitation: ProjectInvitation,
): ProjectInvitationReadModel {
	const state = invitation.toState();
	return {
		id: state.id,
		projectId: state.projectId,
		email: state.email,
		role: state.role,
		status: state.status,
		inviter: { ...state.inviter },
		acceptedByUserId: state.acceptedByUserId,
		expiresAt: state.expiresAt.toISOString(),
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
		acceptedAt: state.acceptedAt === null ? null : state.acceptedAt.toISOString(),
		revokedAt: state.revokedAt === null ? null : state.revokedAt.toISOString(),
	};
}
