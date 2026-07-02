import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ListProjectInvitationsQuery {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
}
