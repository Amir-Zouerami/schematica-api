import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for recomputing a staged import diff against the current active API document. */
export interface GetImportDiffQuery {
	readonly projectId: EntityId;
	readonly importJobId: EntityId;
	readonly actor: AuthenticatedActor;
}
