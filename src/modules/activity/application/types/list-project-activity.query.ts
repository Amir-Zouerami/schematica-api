import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for the project activity stream shown on dashboard and editor sidebars. */
export interface ListProjectActivityQuery extends PaginationInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
