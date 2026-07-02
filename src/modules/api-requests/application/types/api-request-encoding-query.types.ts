import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiRequestEncodingState } from '@/modules/api-requests/domain/types/api-request-encoding-state.interface';

/** Query for listing requestBody encoding objects under one operation media type. */
export interface ListApiRequestEncodingsQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly mediaType: string;
}

/** Result for requestBody encoding object lists. */
export interface ListApiRequestEncodingsResult {
	readonly encodings: readonly ApiRequestEncodingState[];
	readonly revision: number;
}

/** Query for reading one requestBody encoding object. */
export interface GetApiRequestEncodingQuery extends ListApiRequestEncodingsQuery {
	readonly propertyName: string;
}

/** Result for reading one requestBody encoding object. */
export interface GetApiRequestEncodingResult {
	readonly encoding: ApiRequestEncodingState;
	readonly revision: number;
}
