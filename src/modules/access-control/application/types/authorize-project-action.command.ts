import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ProjectPermission } from '@/modules/access-control/domain/types/project-permission.type';

/**
 * Authorization command used by project-scoped use-cases before reading or mutating protected state.
 */
export interface AuthorizeProjectActionCommand {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly permission: ProjectPermission;
}
