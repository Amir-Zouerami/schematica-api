import type { RetargetOperationCommentsCommand } from '@/modules/comments/application/types/retarget-operation-comments.command';
/** Keeps the discussion of an operation attached when it moves. */
export interface OperationCommentRetargeter {
	execute(command: RetargetOperationCommentsCommand): Promise<void>;
}
