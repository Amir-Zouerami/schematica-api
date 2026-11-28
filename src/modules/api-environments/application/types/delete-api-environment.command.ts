import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface DeleteApiEnvironmentCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly environmentId: EntityId;
	/** The version of the environment the person decided to delete. */
	readonly expectedEtag: string;
}
