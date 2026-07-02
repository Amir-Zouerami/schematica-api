import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Command for removing a direct project membership. */
export interface DeleteProjectMembershipCommand {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
	readonly targetUserId: EntityId;
}
