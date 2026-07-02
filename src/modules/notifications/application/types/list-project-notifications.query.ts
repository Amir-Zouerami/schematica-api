import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ListProjectNotificationsQuery extends PaginationInput {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly unreadOnly: boolean;
}
