import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for reading the active OpenAPI document of a project. */
export interface GetCurrentApiDocumentQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
