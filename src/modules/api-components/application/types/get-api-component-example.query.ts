import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for reading one reusable component example. */
export interface GetApiComponentExampleQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly name: string;
}
