import type { CommentResourceKind } from '@/modules/comments/domain/types/comment-resource-kind.type';
import type { AuthenticatedActor } from '@/shared/application/types/authenticated-actor.interface';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

export interface ListCommentThreadsQuery {
	readonly actor: AuthenticatedActor;
	readonly projectId: EntityId;
	readonly includeResolved: boolean;
	readonly resource?: {
		readonly kind: CommentResourceKind;
		readonly entityId?: EntityId | null;
		readonly path?: string | null;
		readonly method?: string | null;
		readonly statusCode?: string | null;
		readonly mediaType?: string | null;
		readonly name?: string | null;
	};
}
