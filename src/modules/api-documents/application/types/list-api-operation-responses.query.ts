import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for extracting response/example read models from the active OpenAPI document. */
export interface ListApiOperationResponsesQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
