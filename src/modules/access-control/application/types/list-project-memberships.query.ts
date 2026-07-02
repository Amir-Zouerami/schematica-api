import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ListProjectMembershipsQuery {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
}
