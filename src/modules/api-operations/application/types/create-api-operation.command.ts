import type { ApiOperationWriteInput } from '@/modules/api-operations/domain/types/api-operation-write.input';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/**
 * Creates one operation in the active OpenAPI document. The expected revision is the HTTP If-Match
 * token decoded at the controller boundary so stale editors cannot create duplicate/old operations.
 */
export interface CreateApiOperationCommand extends ApiOperationWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
}
