import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiResponseContentWriteInput } from '@/modules/api-responses/domain/types/api-response-content-write.input';

/** Command for creating or replacing one response content media type. */
export interface UpsertApiResponseContentCommand extends ApiResponseContentWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
}
