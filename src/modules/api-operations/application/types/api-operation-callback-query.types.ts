import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationCallbackState } from '@/modules/api-operations/domain/types/api-operation-callback-state.interface';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';

export interface ListApiOperationCallbacksQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

export interface ListApiOperationCallbacksResult {
	readonly callbacks: readonly ApiOperationCallbackState[];
	readonly revision: number;
}

export interface GetApiOperationCallbackQuery extends ListApiOperationCallbacksQuery {
	readonly name: string;
}

export interface GetApiOperationCallbackResult {
	readonly callback: ApiOperationCallbackState;
	readonly revision: number;
}
