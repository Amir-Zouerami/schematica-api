import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface GetExportArtifactQuery {
	readonly projectId: EntityId;
	readonly exportJobId: EntityId;
	readonly actor: AuthenticatedActor;
}
