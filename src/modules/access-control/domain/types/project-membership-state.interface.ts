import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { ProjectRole } from './project-role.type';

/**
 * Persistable project membership state. The future DB repository should enforce uniqueness on
 * projectId + userId; the domain entity enforces role and timestamp invariants.
 */
export interface ProjectMembershipState {
	readonly projectId: EntityId;
	readonly userId: EntityId;
	readonly role: ProjectRole;
	readonly createdAt: Date;
	readonly updatedAt: Date;
}
