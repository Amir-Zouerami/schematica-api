import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface DeleteProjectCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	/** The version of the project the person decided to delete. */
	readonly expectedEtag: string;
}
