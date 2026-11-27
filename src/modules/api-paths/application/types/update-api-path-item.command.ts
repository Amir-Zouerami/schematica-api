import type { ApiPathItemWriteInput } from '@/modules/api-paths/domain/types/api-path-item-write.input';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface UpdateApiPathItemCommand extends ApiPathItemWriteInput {
	readonly projectId: EntityId;
	readonly actor: AuthenticatedActor;
	readonly expectedRevision: number;
	readonly path: string;
}
