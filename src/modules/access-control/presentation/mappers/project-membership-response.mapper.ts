import type { ProjectMemberReadModel } from '@/modules/access-control/application/types/project-member-read-model.interface';
import type { ProjectMembershipReadModel } from '@/modules/access-control/application/types/project-membership-read-model.interface';

import type { ProjectMembershipListResponseDto } from '../dto/project-membership-list-response.dto';
import type { ProjectMembershipResponseDto } from '../dto/project-membership-response.dto';

export function toProjectMembershipResponseDto(
	model: ProjectMembershipReadModel,
): ProjectMembershipResponseDto {
	return {
		projectId: model.projectId,
		userId: model.userId,
		role: model.role,
		createdAt: model.createdAt,
		updatedAt: model.updatedAt,
	};
}

export function toProjectMembershipListResponseDto(
	models: readonly ProjectMemberReadModel[],
): ProjectMembershipListResponseDto {
	return {
		items: models.map((model) => ({
			...toProjectMembershipResponseDto(model),
			displayName: model.displayName,
			email: model.email,
		})),
	};
}
