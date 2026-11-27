import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Query for responses attached to a single operation. */
export interface ListApiResponsesQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
}
