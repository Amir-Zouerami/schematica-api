import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface EditCommentThreadCommand {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly threadId: EntityId;
	readonly body: string;
}
