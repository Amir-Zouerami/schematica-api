import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiResponseObjectKind } from '@/modules/api-responses/domain/types/api-response-object-kind.type';
import type { ApiResponseObjectState } from '@/modules/api-responses/domain/types/api-response-object-state.interface';

/** Query for listing response headers or links attached to one operation/status code. */
export interface ListApiResponseObjectsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
	readonly kind: ApiResponseObjectKind;
}

/** Result for response header/link lists. */
export interface ListApiResponseObjectsResult {
	readonly objects: readonly ApiResponseObjectState[];
	readonly revision: number;
}

/** Query for reading one response header or link. */
export interface GetApiResponseObjectQuery extends ListApiResponseObjectsQuery {
	readonly name: string;
}

/** Result for reading one response header or link. */
export interface GetApiResponseObjectResult {
	readonly object: ApiResponseObjectState;
	readonly revision: number;
}
