import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for listing staged/applied imports for one project. */
export interface ListImportsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
