import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for reading document-level OpenAPI metadata. */
export interface ReadApiMetadataQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
