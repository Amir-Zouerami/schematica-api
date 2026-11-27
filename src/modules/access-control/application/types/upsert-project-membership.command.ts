import type { ProjectRole } from '@/modules/access-control/domain/types/project-role.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Command for granting or changing a direct project membership. */
export interface UpsertProjectMembershipCommand {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly targetUserId: EntityId;
	readonly role: ProjectRole;
}
