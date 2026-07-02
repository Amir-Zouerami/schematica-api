import { describe, expect, it } from 'vitest';

import { CommentThread } from '@/modules/comments/domain/comment-thread.entity';
import { createEntityId } from '@/shared/domain/entity-id';

const projectId = createEntityId();
const actor = {
	userId: createEntityId(),
	displayName: 'Ava Editor',
	email: 'ava@example.com',
};

/** Comment targets must remain stable across frontend route changes and mixed-language labels. */
describe('CommentThread', () => {
	it('normalizes operation targets and preserves Persian body text', () => {
		const thread = CommentThread.create({
			projectId,
			author: actor,
			now: new Date('2026-06-26T10:00:00.000Z'),
			thread: {
				kind: 'api_operation',
				label: 'GET /users توضیح',
				path: '/users',
				method: 'get',
				body: 'این endpoint باید مثال خطا داشته باشد.',
			},
		});

		const state = thread.toState();
		expect(state.body).toBe('این endpoint باید مثال خطا داشته باشد.');
		expect(state.resource.method).toBe('GET');
		expect(state.resource.key).toContain('api_operation');
		expect(state.resolved).toBe(false);
	});

	it('keeps resolution history without rewriting original author', () => {
		const thread = CommentThread.create({
			projectId,
			author: actor,
			now: new Date('2026-06-26T10:00:00.000Z'),
			thread: {
				kind: 'api_response_example',
				path: '/users/{id}',
				method: 'GET',
				statusCode: '404',
				mediaType: 'application/json',
				name: 'missing-user',
				body: 'Check wording.',
			},
		});

		const resolver = {
			userId: createEntityId(),
			displayName: 'Nina Reviewer',
			email: null,
		};
		const resolved = thread.resolve(resolver, new Date('2026-06-26T11:00:00.000Z'));
		const reopened = resolved.reopen(new Date('2026-06-26T12:00:00.000Z'));

		expect(resolved.toState().author.displayName).toBe('Ava Editor');
		expect(resolved.toState().resolvedBy?.displayName).toBe('Nina Reviewer');
		expect(reopened.toState().resolved).toBe(false);
		expect(reopened.toState().resolvedBy).toBeNull();
	});
});
