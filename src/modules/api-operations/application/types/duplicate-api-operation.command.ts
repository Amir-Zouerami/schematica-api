import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Duplicates an existing operation to a new path/method. Optional metadata overrides let the editor
 * avoid accidental duplicate operationIds while preserving advanced raw OpenAPI fields by default.
 */
export interface DuplicateApiOperationCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly sourcePath: string;
	readonly sourceMethod: ApiOperationMethod;
	readonly targetPath: string;
	readonly targetMethod: ApiOperationMethod;
	readonly operationId?: string | null;
	readonly summary?: string | null;
}
