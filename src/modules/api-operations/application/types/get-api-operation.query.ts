import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';

/**
 * Query for a single operation identified by OpenAPI path and method. Path stays a query value at the
 * HTTP edge because OpenAPI paths contain slashes and route-template braces.
 */
export interface GetApiOperationQuery {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly path: string;
	readonly method: ApiOperationMethod;
}
