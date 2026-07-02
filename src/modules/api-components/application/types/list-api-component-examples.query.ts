import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for listing reusable component examples. */
export interface ListApiComponentExamplesQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
