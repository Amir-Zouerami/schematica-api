import type { PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ListProjectsQuery extends PaginationInput {
	readonly actorUserId: EntityId;
}
