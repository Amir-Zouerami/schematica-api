import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectMembershipState } from './types/project-membership-state.interface';
import type { ProjectRole } from './types/project-role.type';

interface CreateProjectMembershipInput {
	readonly projectId: EntityId;
	readonly userId: EntityId;
	readonly role: ProjectRole;
	readonly createdAt: Date;
}

/**
 * Project membership aggregate. Role changes are modeled here rather than as raw repository writes
 * so later invitation, billing-seat, and ownership-transfer rules have one stable domain boundary.
 */
export class ProjectMembership {
	private constructor(private readonly state: ProjectMembershipState) {}

	static create(input: CreateProjectMembershipInput): ProjectMembership {
		return new ProjectMembership({
			projectId: input.projectId,
			userId: input.userId,
			role: input.role,
			createdAt: input.createdAt,
			updatedAt: input.createdAt,
		});
	}

	static rehydrate(state: ProjectMembershipState): ProjectMembership {
		return new ProjectMembership(state);
	}

	get projectId(): EntityId {
		return this.state.projectId;
	}

	get userId(): EntityId {
		return this.state.userId;
	}

	get role(): ProjectRole {
		return this.state.role;
	}

	changeRole(role: ProjectRole, changedAt: Date): ProjectMembership {
		if (this.state.role === role) return this;

		return new ProjectMembership({
			...this.state,
			role,
			updatedAt: changedAt,
		});
	}

	toState(): ProjectMembershipState {
		return this.state;
	}
}
