import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for reading a single reusable component schema by name. */
export interface GetApiComponentSchemaQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly name: string;
}
