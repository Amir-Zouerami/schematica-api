import type { ProjectMembership } from '../domain/project-membership.entity';
import type { ProjectMembershipReadModel } from './types/project-membership-read-model.interface';

/**
 * Converts the membership aggregate into an API-safe read model without exposing persistence state
 * or Date instances beyond the application boundary.
 */
export function toProjectMembershipReadModel(
	membership: ProjectMembership,
): ProjectMembershipReadModel {
	const state = membership.toState();

	return {
		projectId: state.projectId,
		userId: state.userId,
		role: state.role,
		createdAt: state.createdAt.toISOString(),
		updatedAt: state.updatedAt.toISOString(),
	};
}
