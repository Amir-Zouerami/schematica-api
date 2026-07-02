import type { EntityId } from '@/shared/domain/types/entity-id.type';
import type { CommentResourceState } from '@/modules/comments/domain/types/comment-resource-state.interface';

/** Business object that a notification opens in the editor or viewer UI. */
export interface NotificationSubjectState {
	readonly type: 'comment_thread';
	readonly id: EntityId;
	readonly resource: CommentResourceState;
}
