import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiRequestExampleWriteInput } from '@/modules/api-requests/domain/types/api-request-example-write.input';

/** Creates or replaces one named example under operation requestBody media type. */
export interface UpsertApiRequestBodyExampleCommand extends ApiRequestExampleWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}
