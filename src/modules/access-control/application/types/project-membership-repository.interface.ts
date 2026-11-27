import type { ProjectMembership } from '@/modules/access-control/domain/project-membership.entity';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Persistence port for project memberships. Database implementations should make project/user lookup
 * index-backed because authorization checks will sit on common request paths.
 */
export interface ProjectMembershipRepository {
	save(membership: ProjectMembership): Promise<void>;
	findByProjectAndUser(projectId: EntityId, userId: EntityId): Promise<ProjectMembership | null>;
	listByProjectId(projectId: EntityId): Promise<readonly ProjectMembership[]>;
	listProjectIdsByUser(userId: EntityId): Promise<readonly EntityId[]>;
	deleteByProjectAndUser(projectId: EntityId, userId: EntityId): Promise<void>;
	deleteByProjectId(projectId: EntityId): Promise<void>;
}
