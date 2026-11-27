import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Command for deleting an operation requestBody object. */
export interface DeleteApiRequestBodyCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}
