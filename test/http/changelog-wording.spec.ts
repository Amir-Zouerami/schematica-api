import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { type HttpApp, startHttpApp, testPassword } from '../fixtures/http-app.fixture';

describe('what the changelog says', () => {
	let app: HttpApp;
	let token = '';
	let root = '';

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
			name: 'Words',
		});
		root = `/projects/${String(project.body['id'])}`;
	});

	afterAll(() => app.close());

	const summaries = async () => {
		const activity = await app.call('GET', `${root}/activity?pageSize=50`, token);
		return (activity.body['items'] as { summary: string }[]).map((item) => item.summary);
	};

	it('speaks of notes, requests and files, not of internal names', async () => {
		const content = JSON.stringify({
			openapi: '3.1.0',
			info: { title: 't', version: '1' },
			paths: { '/pay': { post: { responses: { 200: { description: 'ok' } } } } },
		});
		const preview = await app.call('POST', `${root}/imports/preview`, token, {
			sourceFormat: 'openapi-json',
			content,
		});
		const diff = preview.body['diff'] as { summary: { applyPreconditionEtag: string } };
		await app.call(
			'POST',
			`${root}/imports/${String(preview.body['importJobId'])}/apply`,
			token,
			{ mode: 'replace' },
			{ 'if-match': diff.summary.applyPreconditionEtag },
		);
		const note = await app.call('POST', `${root}/comments`, token, {
			kind: 'api_operation',
			path: '/pay',
			method: 'POST',
			body: 'check the price',
		});
		const one = `${root}/comments/${String(note.body['id'])}`;
		await app.call('PATCH', one, token, { body: 'checked' });
		await app.call('PATCH', `${one}/resolution`, token, { resolved: true });
		await app.call('DELETE', one, token);

		expect(await summaries()).toEqual(
			expect.arrayContaining([
				'Imported an OpenAPI JSON file as the first document.',
				'Added a note on POST /pay.',
				'Edited a note on POST /pay.',
				'Resolved a note on POST /pay.',
				'Deleted a note on POST /pay.',
			]),
		);
		expect((await summaries()).join(' ')).not.toMatch(/api_|thread|openapi-|Upserted/u);
	});
});
