import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { CommentThreadWriteInput } from '@/modules/comments/domain/types/comment-thread-write.input';

export interface CreateCommentThreadCommand extends CommentThreadWriteInput {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
}
