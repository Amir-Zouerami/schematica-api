import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiParameterContentState } from '@/modules/api-requests/domain/types/api-parameter-content-state.interface';
import type { ApiParameterContentWriteInput } from '@/modules/api-requests/domain/types/api-parameter-content-write.input';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Command for creating or replacing one parameter content media type. */
export interface UpsertApiParameterContentCommand extends ApiParameterContentWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

/** Result returned after upserting one parameter content media type. */
export interface UpsertApiParameterContentResult {
	readonly content: ApiParameterContentState;
	readonly revision: number;
}

/** Command for deleting one parameter content media type. */
export interface DeleteApiParameterContentCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly parameterName: string;
	readonly location: ApiParameterLocation;
	readonly mediaType: string;
}

/** Result returned after deleting one parameter content media type. */
export interface DeleteApiParameterContentResult {
	readonly deleted: true;
	readonly revision: number;
}
