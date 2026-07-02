import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { CommentAuthorState } from '@/modules/comments/domain/types/comment-author-state.interface';

export function toCommentAuthor(actor: AuthenticatedActor): CommentAuthorState {
	return {
		userId: actor.userId,
		displayName: actor.displayName,
		email: actor.email,
	};
}
