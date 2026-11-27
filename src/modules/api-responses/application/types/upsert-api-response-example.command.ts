import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiResponseExampleWriteInput } from '@/modules/api-responses/domain/types/api-response-example-write.input';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Creates or replaces one named example under operation/status/media type. */
export interface UpsertApiResponseExampleCommand extends ApiResponseExampleWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
}
