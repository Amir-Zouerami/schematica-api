export const projectNotificationKinds = [
	'comment.mention',
	'comment.thread_created',
	'comment.thread_resolved',
	'comment.thread_reopened',
] as const;

export type ProjectNotificationKind = (typeof projectNotificationKinds)[number];
