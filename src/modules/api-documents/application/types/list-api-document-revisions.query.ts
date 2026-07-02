import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for listing immutable active-document revisions for a project. */
export interface ListApiDocumentRevisionsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
