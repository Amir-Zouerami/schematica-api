import type { CommentThreadState } from '@/modules/comments/domain/types/comment-thread-state.interface';
import type { NotificationSubjectState } from '@/modules/notifications/domain/types/notification-subject-state.interface';

export function toCommentThreadNotificationSubject(
	thread: CommentThreadState,
): NotificationSubjectState {
	return {
		type: 'comment_thread',
		id: thread.id,
		resource: { ...thread.resource },
	};
}

export function buildCommentCreatedNotification(input: {
	readonly actorName: string;
	readonly thread: CommentThreadState;
}): { readonly title: string; readonly body: string } {
	return {
		title: `New comment on ${input.thread.resource.label ?? input.thread.resource.kind}`,
		body: `${input.actorName} commented: ${truncateForNotification(input.thread.body)}`,
	};
}

export function buildCommentResolutionNotification(input: {
	readonly actorName: string;
	readonly thread: CommentThreadState;
	readonly resolved: boolean;
}): { readonly title: string; readonly body: string } {
	return {
		title: input.resolved ? 'Comment thread resolved' : 'Comment thread reopened',
		body: `${input.actorName} ${input.resolved ? 'resolved' : 'reopened'} a thread on ${input.thread.resource.label ?? input.thread.resource.kind}.`,
	};
}

function truncateForNotification(value: string): string {
	const normalized = value.trim();
	if (normalized.length <= 160) return normalized;
	return `${normalized.slice(0, 157)}...`;
}
