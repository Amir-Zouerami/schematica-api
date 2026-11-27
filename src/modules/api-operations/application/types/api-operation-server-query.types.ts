import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiOperationServerState } from '@/modules/api-operations/domain/types/api-operation-server-state.interface';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ListApiOperationServersQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

export interface ListApiOperationServersResult {
	readonly servers: readonly ApiOperationServerState[];
	readonly revision: number;
}

export interface GetApiOperationServerQuery extends ListApiOperationServersQuery {
	readonly url: string;
}

export interface GetApiOperationServerResult {
	readonly server: ApiOperationServerState;
	readonly revision: number;
}
