import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { type HttpApp, startHttpApp, testPassword } from '../fixtures/http-app.fixture';

describe('deleting something that changed since it was shown', () => {
	let app: HttpApp;
	let token = '';

	beforeAll(async () => {
		app = await startHttpApp();
		const first = await app.call('POST', '/auth/register', '', {
			email: 'admin@example.com',
			displayName: 'Admin',
			password: testPassword,
		});
		token = String(first.body['accessToken']);
	});

	afterAll(() => app.close());

	const remove = (path: string, etag?: string) =>
		app.call('DELETE', path, token, undefined, etag === undefined ? {} : { 'if-match': etag });

	const project = async (name: string) => {
		const reply = await app.call('POST', '/projects', token, {
			namespaceId: defaultNamespaceId,
			name,
		});
		return { path: `/projects/${String(reply.body['id'])}`, etag: String(reply.body['etag']) };
	};

	it('requires the current version of a project', async () => {
		const shown = await project('Billing');
		await app.call(
			'PATCH',
			shown.path,
			token,
			{ name: 'Payments' },
			{ 'if-match': shown.etag },
		);

		expect((await remove(shown.path)).status).toBe(428);
		expect((await remove(shown.path, shown.etag)).status).toBe(412);
		const now = await app.call('GET', shown.path, token);
		expect((await remove(shown.path, String(now.body['etag']))).status).toBe(204);
	});

	it('requires the current version of an environment', async () => {
		const root = `${(await project('Environments')).path}/environments`;
		const created = await app.call('POST', root, token, { name: 'Production' });
		const path = `${root}/${String(created.body['id'])}`;
		const saved = await app.call(
			'PUT',
			path,
			token,
			{ name: 'Live' },
			{ 'if-match': String(created.body['etag']) },
		);

		expect((await remove(path)).status).toBe(428);
		expect((await remove(path, String(created.body['etag']))).status).toBe(412);
		expect((await remove(path, String(saved.body['etag']))).status).toBe(200);
	});
});
