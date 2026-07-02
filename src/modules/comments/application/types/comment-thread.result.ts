import type { CommentThreadState } from '@/modules/comments/domain/types/comment-thread-state.interface';

export interface CommentThreadResult {
	readonly thread: CommentThreadState;
}

export interface CommentThreadListResult {
	readonly items: readonly CommentThreadState[];
}

export interface DeleteCommentThreadResult {
	readonly deleted: boolean;
}
