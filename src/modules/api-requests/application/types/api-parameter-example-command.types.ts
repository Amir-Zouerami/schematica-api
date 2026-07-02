import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';
import type { ApiParameterExampleState } from '@/modules/api-requests/domain/types/api-parameter-example-state.interface';
import type { ApiParameterExampleWriteInput } from '@/modules/api-requests/domain/types/api-parameter-example-write.input';

/** Command for creating or replacing one named parameter example. */
export interface UpsertApiParameterExampleCommand extends ApiParameterExampleWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

/** Result returned after upserting one named parameter example. */
export interface UpsertApiParameterExampleResult {
	readonly example: ApiParameterExampleState;
	readonly revision: number;
}

/** Command for deleting one named parameter example. */
export interface DeleteApiParameterExampleCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly parameterName: string;
	readonly location: ApiParameterLocation;
	readonly name: string;
}

/** Result returned after deleting one named parameter example. */
export interface DeleteApiParameterExampleResult {
	readonly deleted: true;
	readonly revision: number;
}
