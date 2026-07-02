import { describe, expect, it } from 'vitest';

import { ProjectNotification } from '@/modules/notifications/domain/project-notification.entity';
import { createEntityId } from '@/shared/domain/entity-id';

const projectId = createEntityId();
const recipientUserId = createEntityId();
const actor = {
	userId: createEntityId(),
	displayName: 'Ava Editor',
	email: 'ava@example.com',
};
const subject = {
	type: 'comment_thread' as const,
	id: createEntityId(),
	resource: {
		kind: 'api_operation' as const,
		key: 'api_operation:GET:/users',
		label: 'GET /users توضیح',
		entityId: null,
		path: '/users',
		method: 'GET',
		statusCode: null,
		mediaType: null,
		name: null,
	},
};

/** Notifications preserve multilingual resource labels while keeping read state per recipient. */
describe('ProjectNotification', () => {
	it('preserves Persian labels and starts unread', () => {
		const notification = ProjectNotification.create({
			projectId,
			recipientUserId,
			kind: 'comment.thread_created',
			actor,
			subject,
			title: 'New comment',
			body: 'Ava commented on GET /users توضیح',
			now: new Date('2026-06-26T10:00:00.000Z'),
		});

		const state = notification.toState();
		expect(state.subject.resource.label).toBe('GET /users توضیح');
		expect(state.readAt).toBeNull();
	});

	it('marks read and unread without changing the recipient', () => {
		const notification = ProjectNotification.create({
			projectId,
			recipientUserId,
			kind: 'comment.thread_created',
			actor,
			subject,
			title: 'New comment',
			body: 'Ava commented.',
			now: new Date('2026-06-26T10:00:00.000Z'),
		});

		const read = notification.markRead(new Date('2026-06-26T10:05:00.000Z'));
		const unread = read.markUnread(new Date('2026-06-26T10:06:00.000Z'));

		expect(read.toState().recipientUserId).toBe(recipientUserId);
		expect(read.toState().readAt?.toISOString()).toBe('2026-06-26T10:05:00.000Z');
		expect(unread.toState().readAt).toBeNull();
	});
});
