import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiResponsePatchInput } from '@/modules/api-responses/domain/types/api-response-write.input';

/** Updates a response object without changing its operation or status-code identity. */
export interface UpdateApiResponseCommand extends ApiResponsePatchInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
}
