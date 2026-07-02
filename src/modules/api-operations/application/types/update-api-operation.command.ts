import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { ApiOperationPatchInput } from '@/modules/api-operations/domain/types/api-operation-write.input';

/**
 * Updates operation metadata or raw OpenAPI operation JSON while preserving the existing path and
 * method. Moving/renaming paths should be a separate use-case to avoid accidental destructive edits.
 */
export interface UpdateApiOperationCommand extends ApiOperationPatchInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
	readonly method: ApiOperationMethod;
}
