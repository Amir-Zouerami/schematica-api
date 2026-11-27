import type { EntityId } from '@/shared/domain/types/entity-id.type';

import type { CommentAuthorState } from './comment-author-state.interface';
import type { CommentResourceState } from './comment-resource-state.interface';

/** Persisted project comment thread with immutable messages and explicit resolution state. */
export interface CommentThreadState {
	readonly id: EntityId;
	readonly projectId: EntityId;
	readonly resource: CommentResourceState;
	readonly author: CommentAuthorState;
	readonly body: string;
	readonly resolved: boolean;
	readonly resolvedBy: CommentAuthorState | null;
	readonly resolvedAt: Date | null;
	readonly createdAt: Date;
	readonly updatedAt: Date;
}
