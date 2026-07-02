import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Reads one staged import job and its normalized OpenAPI snapshot for preview screens. */
export interface GetImportJobQuery {
	readonly projectId: EntityId;
	readonly importJobId: EntityId;
	readonly actor: AuthenticatedActor;
}
