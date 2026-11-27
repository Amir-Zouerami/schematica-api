import type { ProjectGrants } from '@/modules/access-control/domain/types/project-grants.interface';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ProjectGrantRepository {
	get(projectId: EntityId): Promise<ProjectGrants>;
	replace(projectId: EntityId, grants: ProjectGrants): Promise<void>;
	listTeamRoles(projectId: EntityId, userId: EntityId): Promise<readonly ProjectRole[]>;
	listProjectIdsByTeamMember(userId: EntityId): Promise<readonly EntityId[]>;
	/** Everyone in a team that was given access. */
	listTeamMemberIds(projectId: EntityId): Promise<readonly EntityId[]>;
	isDenied(projectId: EntityId, userId: EntityId): Promise<boolean>;
	listDeniedProjectIds(userId: EntityId): Promise<readonly EntityId[]>;
}
