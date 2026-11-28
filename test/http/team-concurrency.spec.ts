import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type HttpApp, startHttpApp, testPassword } from '../fixtures/http-app.fixture';

describe('editing teams', () => {
	let app: HttpApp;
	let admin = '';

	beforeAll(async () => {
		app = await startHttpApp();
		const first = await app.call('POST', '/auth/register', '', {
			email: 'admin@example.com',
			displayName: 'Admin',
			password: testPassword,
		});
		admin = String(first.body['accessToken']);
	});

	afterAll(() => app.close());

	const create = async (name: string) => {
		const reply = await app.call('POST', '/admin/teams', admin, { name });
		return {
			path: `/admin/teams/${String(reply.body['id'])}`,
			etag: String(reply.body['etag']),
		};
	};
	const edit = (path: string, name: string, etag?: string) =>
		app.call('PATCH', path, admin, { name }, etag === undefined ? {} : { 'if-match': etag });

	it('requires the version being edited and refuses an old one', async () => {
		const team = await create('Design');

		expect((await edit(team.path, 'Design 2')).status).toBe(428);
		const saved = await edit(team.path, 'Design 2', team.etag);
		expect(saved.status).toBe(200);
		expect(saved.body['etag']).not.toBe(team.etag);
		expect((await edit(team.path, 'Design 3', team.etag)).status).toBe(412);
		expect((await edit(team.path, 'Design 3', String(saved.body['etag']))).status).toBe(200);
	});

	it('lists each team with its version', async () => {
		const team = await create('Listed');
		const list = await app.call('GET', '/teams', admin);

		expect(list.body['items']).toContainEqual(
			expect.objectContaining({ name: 'Listed', etag: team.etag }),
		);
	});

	it('lets exactly one of two simultaneous edits win', async () => {
		const team = await create('Race');
		const replies = await Promise.all([
			edit(team.path, 'Race A', team.etag),
			edit(team.path, 'Race B', team.etag),
		]);

		expect(replies.map((reply) => reply.status).sort()).toEqual([200, 412]);
	});
});
