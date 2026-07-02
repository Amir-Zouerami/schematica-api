import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiResponseObjectState } from '@/modules/api-responses/domain/types/api-response-object-state.interface';
import type { ApiResponseObjectWriteInput } from '@/modules/api-responses/domain/types/api-response-object-write.input';

/** Command for creating or replacing one named response header or link object. */
export interface UpsertApiResponseObjectCommand extends ApiResponseObjectWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
}

/** Result returned after upserting one response header or link object. */
export interface UpsertApiResponseObjectResult {
	readonly object: ApiResponseObjectState;
	readonly revision: number;
}

/** Command for deleting one named response header or link object. */
export interface DeleteApiResponseObjectCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
	readonly kind: ApiResponseObjectWriteInput['kind'];
	readonly name: string;
}

/** Result returned after deleting one response header or link object. */
export interface DeleteApiResponseObjectResult {
	readonly deleted: true;
	readonly revision: number;
}
