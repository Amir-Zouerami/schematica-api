import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for listing reusable schemas in the active OpenAPI document. */
export interface ListApiComponentSchemasQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
