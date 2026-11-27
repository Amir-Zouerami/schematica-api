import type { MyProjectInvitationReadModel } from '@/modules/project-invitations/application/types/my-project-invitation-read-model.interface';
import type { ProjectInvitationReadModel } from '@/modules/project-invitations/application/types/project-invitation-read-model.interface';

import type { MyProjectInvitationListResponseDto } from '../dto/my-project-invitation-list-response.dto';
import type { ProjectInvitationListResponseDto } from '../dto/project-invitation-list-response.dto';
import type { ProjectInvitationResponseDto } from '../dto/project-invitation-response.dto';

export function toProjectInvitationResponseDto(
	invitation: ProjectInvitationReadModel,
): ProjectInvitationResponseDto {
	return {
		id: invitation.id,
		projectId: invitation.projectId,
		email: invitation.email,
		role: invitation.role,
		status: invitation.status,
		inviter: { ...invitation.inviter },
		acceptedByUserId: invitation.acceptedByUserId,
		expiresAt: invitation.expiresAt,
		createdAt: invitation.createdAt,
		updatedAt: invitation.updatedAt,
		acceptedAt: invitation.acceptedAt,
		revokedAt: invitation.revokedAt,
	};
}

export function toProjectInvitationListResponseDto(
	items: readonly ProjectInvitationReadModel[],
): ProjectInvitationListResponseDto {
	return { items: items.map(toProjectInvitationResponseDto) };
}

export function toMyProjectInvitationListResponseDto(
	items: readonly MyProjectInvitationReadModel[],
): MyProjectInvitationListResponseDto {
	return {
		items: items.map((item) => ({
			...toProjectInvitationResponseDto(item),
			projectName: item.projectName,
		})),
	};
}
