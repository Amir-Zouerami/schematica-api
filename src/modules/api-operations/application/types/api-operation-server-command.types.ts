import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiOperationServerState } from '@/modules/api-operations/domain/types/api-operation-server-state.interface';
import type { ApiOperationServerWriteInput } from '@/modules/api-operations/domain/types/api-operation-server-write.input';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface UpsertApiOperationServerCommand extends ApiOperationServerWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}

export interface UpsertApiOperationServerResult {
	readonly server: ApiOperationServerState;
	readonly revision: number;
}

export interface DeleteApiOperationServerCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly url: string;
}

export interface DeleteApiOperationServerResult {
	readonly deleted: true;
	readonly revision: number;
}
