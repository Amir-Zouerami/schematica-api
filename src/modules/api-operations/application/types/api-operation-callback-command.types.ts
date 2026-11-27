import type { ApiOperationCallbackState } from '@/modules/api-operations/domain/types/api-operation-callback-state.interface';
import type { ApiOperationCallbackWriteInput } from '@/modules/api-operations/domain/types/api-operation-callback-write.input';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface UpsertApiOperationCallbackCommand extends ApiOperationCallbackWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

export interface UpsertApiOperationCallbackResult {
	readonly callback: ApiOperationCallbackState;
	readonly revision: number;
}

export interface DeleteApiOperationCallbackCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly name: string;
}

export interface DeleteApiOperationCallbackResult {
	readonly deleted: true;
	readonly revision: number;
}
