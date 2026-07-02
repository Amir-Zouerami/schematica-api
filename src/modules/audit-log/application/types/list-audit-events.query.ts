import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { PaginationInput } from '@/shared/application/types/pagination.type';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for project-scoped audit history. */
export interface ListAuditEventsQuery extends PaginationInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
