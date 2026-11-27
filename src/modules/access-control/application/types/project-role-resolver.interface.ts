import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** What one person may be in one project, from every source of access. */
export interface ProjectRoleResolver {
	resolve(projectId: EntityId, userId: EntityId): Promise<ProjectRole | null>;
	/** The projects a person was given access to, directly or through a team. */
	listProjectIds(userId: EntityId): Promise<readonly EntityId[]>;
}
