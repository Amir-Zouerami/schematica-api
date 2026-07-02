import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';
import type { ApiParameterExampleState } from '@/modules/api-requests/domain/types/api-parameter-example-state.interface';

/** Query for listing named examples under one operation parameter. */
export interface ListApiParameterExamplesQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly parameterName: string;
	readonly location: ApiParameterLocation;
}

/** Result for named operation parameter example lists. */
export interface ListApiParameterExamplesResult {
	readonly examples: readonly ApiParameterExampleState[];
	readonly revision: number;
}

/** Query for reading one named operation parameter example. */
export interface GetApiParameterExampleQuery extends ListApiParameterExamplesQuery {
	readonly name: string;
}

/** Result for reading one named operation parameter example. */
export interface GetApiParameterExampleResult {
	readonly example: ApiParameterExampleState;
	readonly revision: number;
}
