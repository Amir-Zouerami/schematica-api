import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for import source formats available to a project member. */
export interface ListImportFormatsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
