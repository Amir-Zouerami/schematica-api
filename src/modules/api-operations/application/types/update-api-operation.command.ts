import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiOperationPatchInput } from '@/modules/api-operations/domain/types/api-operation-write.input';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Updates operation metadata or raw OpenAPI operation JSON. `path` and `method` identify the
 * operation; `location` additionally moves it, in the same revision as the other changes.
 */
export interface UpdateApiOperationCommand extends ApiOperationPatchInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly location?: { readonly path: string; readonly method: ApiOperationMethod };
}
