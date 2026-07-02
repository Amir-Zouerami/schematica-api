import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';
import type { ApiParameterContentState } from '@/modules/api-requests/domain/types/api-parameter-content-state.interface';

/** Query for listing content media types under one operation parameter. */
export interface ListApiParameterContentQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly parameterName: string;
	readonly location: ApiParameterLocation;
}

/** Result for operation parameter content media type lists. */
export interface ListApiParameterContentResult {
	readonly content: readonly ApiParameterContentState[];
	readonly revision: number;
}

/** Query for reading one operation parameter content media type. */
export interface GetApiParameterContentQuery extends ListApiParameterContentQuery {
	readonly mediaType: string;
}

/** Result for reading one operation parameter content media type. */
export interface GetApiParameterContentResult {
	readonly content: ApiParameterContentState;
	readonly revision: number;
}
