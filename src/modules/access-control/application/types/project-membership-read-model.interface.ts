import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';

/**
 * Read model exposed to controllers. It deliberately does not expose invitation or billing metadata
 * until those concepts exist in the domain.
 */
export interface ProjectMembershipReadModel {
	readonly projectId: EntityId;
	readonly userId: EntityId;
	readonly role: ProjectRole;
	readonly createdAt: string;
	readonly updatedAt: string;
}
