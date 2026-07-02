import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiParameterLocation } from '@/modules/api-requests/domain/types/api-parameter-location.type';

/** Command for deleting one operation parameter by OpenAPI identity: name plus location. */
export interface DeleteApiParameterCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly name: string;
	readonly location: ApiParameterLocation;
}
