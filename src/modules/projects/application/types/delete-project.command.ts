import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface DeleteProjectCommand {
	readonly projectId: EntityId;
	readonly actorUserId: EntityId;
}
