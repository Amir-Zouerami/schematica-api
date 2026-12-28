import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { CommentThreadRepository } from '@/modules/comments/application/types/comment-thread-repository.interface';

import { COMMENT_THREAD_REPOSITORY } from '@/modules/comments/application/tokens/comments.tokens';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { type HttpApp, startHttpApp, testPassword } from '../fixtures/http-app.fixture';

describe('changes to one note at the same time', () => {
	let app: HttpApp;
	let token = '';
	let notes = '';

	beforeAll(async () => {
		app = await startHttpApp();
		const first = await app.call('POST', '/auth/register', '', {
			email: 'admin@example.com',
			displayName: 'Admin',
			password: testPassword,
		});
		token = String(first.body['accessToken']);
		const project = await app.call('POST', '/projects', token, {
			namespaceId: defaultNamespaceId,
			name: 'Notes',
		});
		notes = `/projects/${String(project.body['id'])}/comments`;
	});

	afterAll(() => app.close());

	const write = async () => {
		const reply = await app.call('POST', notes, token, {
			kind: 'api_operation',
			path: '/pay',
			method: 'POST',
			label: 'POST /pay',
			body: 'first words',
		});
		return `${notes}/${String(reply.body['id'])}`;
	};

	/** Sends another request just after the next one has read the note. */
	function meanwhile(request: () => Promise<unknown>): () => Promise<unknown> {
		const repository = app.resolve<CommentThreadRepository>(COMMENT_THREAD_REPOSITORY);
		const find = repository.findById.bind(repository);
		let other: Promise<unknown> = Promise.resolve();
		vi.spyOn(repository, 'findById').mockImplementationOnce(async (id) => {
			const found = await find(id);
			other = request();
			await new Promise((resolve) => setTimeout(resolve, 100));
			return found;
		});
		return () => other;
	}

	const listed = async () =>
		JSON.stringify((await app.call('GET', `${notes}?includeResolved=true`, token)).body);

	it('does not bring a deleted note back by resolving it', async () => {
		const note = await write();
		const settled = meanwhile(() => app.call('DELETE', note, token));

		await app.call('PATCH', `${note}/resolution`, token, { resolved: true });
		await settled();

		expect(await listed()).not.toContain(note.split('/').at(-1));
	});

	it('does not undo an edit made while the note is being resolved', async () => {
		const note = await write();
		const settled = meanwhile(() => app.call('PATCH', note, token, { body: 'second words' }));

		await app.call('PATCH', `${note}/resolution`, token, { resolved: true });
		await settled();

		expect(await listed()).toContain('second words');
	});
});
