import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for reading one immutable active-document revision. */
export interface GetApiDocumentRevisionQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly revision: number;
}
