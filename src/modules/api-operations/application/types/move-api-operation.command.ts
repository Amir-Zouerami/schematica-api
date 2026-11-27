import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Moves an operation to a new OpenAPI path/method without changing the operation body. This is kept
 * separate from metadata updates so renaming an endpoint cannot accidentally erase vendor extensions.
 */
export interface MoveApiOperationCommand {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly sourcePath: string;
	readonly sourceMethod: ApiOperationMethod;
	readonly targetPath: string;
	readonly targetMethod: ApiOperationMethod;
}
