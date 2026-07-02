import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for export formats available to a project member. */
export interface ListExportFormatsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
}
