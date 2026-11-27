import type { CommentThread } from '@/modules/comments/domain/comment-thread.entity';
import type { EntityId } from '@/shared/domain/types/entity-id.type';

/** Repository port for project discussion threads. */
export interface CommentThreadRepository {
	save(thread: CommentThread): Promise<void>;
	findById(threadId: EntityId): Promise<CommentThread | null>;
	listByProject(input: {
		readonly projectId: EntityId;
		readonly includeResolved: boolean;
		readonly resourceKey?: string;
	}): Promise<readonly CommentThread[]>;
	delete(threadId: EntityId): Promise<boolean>;
	deleteByProject(projectId: EntityId): Promise<void>;
}
