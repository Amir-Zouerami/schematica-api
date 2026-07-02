import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Restores a previous API-document revision into a new current revision. The target revision is not
 * overwritten; restore is itself a new edit protected by the current document If-Match revision.
 */
export interface RestoreApiDocumentRevisionCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly targetRevision: number;
	readonly expectedCurrentRevision: number;
}
