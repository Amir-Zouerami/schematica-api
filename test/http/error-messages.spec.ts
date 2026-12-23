import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { type HttpApp, startHttpApp } from '../fixtures/http-app.fixture';

describe('what a person is told when a request is refused', () => {
	let app: HttpApp;
	let token = '';

	beforeAll(async () => {
		app = await startHttpApp();
		const first = await app.call('POST', '/auth/register', '', {
			email: 'admin@example.com',
			displayName: 'Admin',
			password: 'a-long-password',
		});
		token = String(first.body['accessToken']);
	});

	afterAll(() => app.close());

	const message = async (promise: ReturnType<HttpApp['call']>) => {
		const reply = await promise;
		return { status: reply.status, message: String(reply.body['message']) };
	};

	it('names every field that is missing or wrong in a body', async () => {
		const reply = await message(
			app.call('POST', '/projects', token, { name: 'x'.repeat(121), namespaceId: 'nope' }),
		);

		expect(reply.status).toBe(400);
		expect(reply.message).toBe(
			'namespaceId must be a valid id; name is too long: at most 120 characters',
		);
	});

	it('keeps the shape clients already read: the error code and a list of problems', async () => {
		const reply = await app.call('POST', '/projects', token, { name: 'x'.repeat(121) });

		expect(reply.status).toBe(400);
		expect(reply.body['errorCode']).toBe('HTTP_EXCEPTION');
		expect(reply.body['details']).toEqual([
			'namespaceId is required',
			'name is too long: at most 120 characters',
		]);
	});

	it('says a field is required when it was left out', async () => {
		const reply = await message(app.call('POST', '/projects', token, {}));

		expect(reply.message).toContain('namespaceId is required');
		expect(reply.message).toContain('name is required');
	});

	it('gives the whole path of a field inside a list', async () => {
		const reply = await message(
			app.call('POST', '/projects', token, {
				namespaceId: defaultNamespaceId,
				name: 'Links',
				links: [{ name: 'Wiki', url: 'https://wiki.example.com' }, { url: 5 }],
			}),
		);

		expect(reply.message).toContain('links[1].name is required');
	});

	it('says which entry of a list is not an id', async () => {
		const reply = await message(
			app.call('POST', '/admin/teams', token, { name: 'Team', memberIds: ['nope'] }),
		);

		expect(reply.message).toBe('every entry of memberIds must be a valid id');
	});

	it('says which kind of value an address expected', async () => {
		expect(await message(app.call('GET', '/projects/not-an-id', token))).toEqual({
			status: 400,
			message: 'An id in the address is not a valid UUID.',
		});
	});

	it('says which address does not exist, not just "Not Found"', async () => {
		const reply = await message(app.call('GET', '/projects/definitely/not/here', token));

		expect(reply.status).toBe(404);
		expect(reply.message).toMatch(/^There is no such address: GET /);
	});

	it('tells someone without a role how to get one', async () => {
		const made = await app.call('POST', '/projects', token, {
			namespaceId: defaultNamespaceId,
			name: 'Private',
		});
		const outsider = await app.call('POST', '/admin/users', token, {
			email: 'o@example.com',
			displayName: 'O',
			password: 'a-long-password',
			systemRole: 'member',
		});
		expect(outsider.status).toBe(201);
		const session = await app.call('POST', '/auth/login', '', {
			email: 'o@example.com',
			password: 'a-long-password',
		});

		const reply = await message(
			app.call(
				'GET',
				`/projects/${String(made.body['id'])}`,
				String(session.body['accessToken']),
			),
		);

		expect(reply).toEqual({
			status: 403,
			message:
				'You do not have access to this project. Ask an owner to give you a role in it.',
		});
	});
});
