import type { InheritedAccess } from '@/modules/access-control/domain/types/project-access-list.interface';
import type { ProjectGrants } from '@/modules/access-control/domain/types/project-grants.interface';
import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ProjectGrantRepository {
	get(projectId: EntityId): Promise<ProjectGrants>;
	replace(projectId: EntityId, grants: ProjectGrants): Promise<void>;
	listTeamRoles(projectId: EntityId, userId: EntityId): Promise<readonly ProjectRole[]>;
	/** What the project's namespace gives one person, directly and through teams. */
	listNamespaceRoles(projectId: EntityId, userId: EntityId): Promise<readonly ProjectRole[]>;
	/** The access the project's namespace gives everyone. */
	getInheritedAccess(projectId: EntityId): Promise<InheritedAccess>;
	/** Everyone in a team that was given access. */
	listTeamMemberIds(projectId: EntityId): Promise<readonly EntityId[]>;
	/** Everyone the project's namespace gives a role, directly or through a team. */
	listNamespaceUserIds(projectId: EntityId): Promise<readonly EntityId[]>;
	isDenied(projectId: EntityId, userId: EntityId): Promise<boolean>;
	/** Projects a person reaches through a team or the namespace, not counting their own memberships. */
	listProjectIdsGrantedTo(userId: EntityId): Promise<readonly EntityId[]>;
	listDeniedProjectIds(userId: EntityId): Promise<readonly EntityId[]>;
}
