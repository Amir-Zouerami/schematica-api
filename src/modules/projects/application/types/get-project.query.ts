import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface GetProjectQuery {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
}
