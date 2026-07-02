import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiRequestEncodingState } from '@/modules/api-requests/domain/types/api-request-encoding-state.interface';
import type { ApiRequestEncodingWriteInput } from '@/modules/api-requests/domain/types/api-request-encoding-write.input';

/** Command for creating or replacing one requestBody encoding object. */
export interface UpsertApiRequestEncodingCommand extends ApiRequestEncodingWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

/** Result returned after upserting one requestBody encoding object. */
export interface UpsertApiRequestEncodingResult {
	readonly encoding: ApiRequestEncodingState;
	readonly revision: number;
}

/** Command for deleting one requestBody encoding object. */
export interface DeleteApiRequestEncodingCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly mediaType: string;
	readonly propertyName: string;
}

/** Result returned after deleting one requestBody encoding object. */
export interface DeleteApiRequestEncodingResult {
	readonly deleted: true;
	readonly revision: number;
}
