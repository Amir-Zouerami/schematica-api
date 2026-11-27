import type { AddressInfo, Server } from 'node:net';

import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { ExternalIdentityProvider } from '@/platform/auth/external/external-identity-provider';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { AppModule } from '@/app.module';
import { EXTERNAL_IDENTITY_PROVIDER } from '@/platform/auth/external/external-identity-provider';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';

interface Reply {
	readonly status: number;
	readonly body: Record<string, never>;
	readonly etag: string;
	readonly headers: Headers;
}

const gitlab: ExternalIdentityProvider = {
	name: 'gitlab',
	enabled: true,
	authorizationUrl: (state) => `https://gitlab.example/authorize?state=${state}`,
	fetchProfile: async (code) => ({
		subject: code,
		email: `${code}@example.com`,
		displayName: `GitLab ${code}`,
	}),
};

describe('access, accounts and notifications over HTTP', () => {
	let app: INestApplication<Server>;
	let baseUrl: string;

	beforeAll(async () => {
		vi.stubEnv('AUTH_MODE', 'local');
		vi.stubEnv('AUTH_ALLOW_DEVELOPMENT_HEADERS', 'false');
		vi.stubEnv('LOG_LEVEL', 'silent');
		const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
			.overrideProvider(EXTERNAL_IDENTITY_PROVIDER)
			.useValue(gitlab)
			.compile();
		app = moduleRef.createNestApplication<INestApplication<Server>>();
		app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
		await app.listen(0, '127.0.0.1');
		baseUrl = `http://127.0.0.1:${String((app.getHttpServer().address() as AddressInfo).port)}`;
	});

	afterAll(async () => {
		await app.close();
		vi.unstubAllEnvs();
	});

	async function call(
		method: string,
		path: string,
		token: string,
		body?: unknown,
		headers: Record<string, string> = {},
	): Promise<Reply> {
		const response = await fetch(baseUrl + path, {
			method,
			headers: {
				'content-type': 'application/json',
				...(token === '' ? {} : { authorization: `Bearer ${token}` }),
				...headers,
			},
			redirect: 'manual',
			...(body === undefined ? {} : { body: JSON.stringify(body) }),
		});
		const text = await response.text();
		const json = response.headers.get('content-type')?.includes('json') === true;
		return {
			status: response.status,
			body: (json ? JSON.parse(text) : {}) as Record<string, never>,
			etag: response.headers.get('etag') ?? '',
			headers: response.headers,
		};
	}

	const field = (reply: Reply, name: string): string => String(reply.body[name]);
	const names = (reply: Reply): string[] =>
		(reply.body['items'] as unknown as { name: string }[]).map((item) => item.name);

	let admin = '';
	let owner = { token: '', id: '' };
	let mate = { token: '', id: '' };
	let projectId = '';

	const account = async (email: string, displayName: string, systemRole = 'member') => {
		const password = 'a-long-password';
		const created = await call('POST', '/admin/users', admin, {
			email,
			displayName,
			password,
			systemRole,
		});
		expect(created.status).toBe(201);
		const session = await call('POST', '/auth/login', '', { email, password });
		return { token: field(session, 'accessToken'), id: field(created, 'id') };
	};

	it('lets an administrator create accounts and refuses everyone else', async () => {
		const first = await call('POST', '/auth/register', '', {
			email: 'admin@example.com',
			displayName: 'Admin',
			password: 'a-long-password',
		});
		admin = field(first, 'accessToken');
		owner = await account('owner@example.com', 'Olive Owner');
		mate = await account('mate@example.com', 'رضا محمدی');

		expect((await call('GET', '/admin/audit-events', owner.token)).status).toBe(403);
		expect((await call('POST', '/admin/teams', owner.token, { name: 'x' })).status).toBe(403);
	});

	it('stops guests creating projects and reading other addresses', async () => {
		const guest = await account('guest@example.com', 'Guest', 'guest');
		expect((await call('POST', '/projects', guest.token, { name: 'Nope' })).status).toBe(403);

		const directory = await call('GET', '/users', guest.token);
		const people = directory.body['items'] as unknown as { id: string; email: string | null }[];
		expect(people.filter((person) => person.email !== null).map((p) => p.id)).toEqual([
			guest.id,
		]);
	});

	it('protects project edits with If-Match and refuses script links', async () => {
		const created = await call('POST', '/projects', owner.token, {
			name: 'Payments',
			links: [{ name: 'Wiki', url: 'https://wiki.example.com' }],
		});
		projectId = field(created, 'id');
		const path = `/projects/${projectId}`;

		expect((await call('PATCH', path, owner.token, { name: 'x' })).status).toBe(428);
		const stale = { 'if-match': 'W/"project-1"' };
		expect((await call('PATCH', path, owner.token, { name: 'x' }, stale)).status).toBe(412);
		const current = { 'if-match': field(created, 'etag') };
		const unsafe = { links: [{ name: 'x', url: 'javascript:alert(1)' }] };
		expect((await call('PATCH', path, owner.token, unsafe, current)).status).toBeGreaterThan(
			399,
		);
		const renamed = await call('PATCH', path, owner.token, { name: 'Billing' }, current);
		expect(renamed.status).toBe(200);
		expect(renamed.body['links']).toEqual([{ name: 'Wiki', url: 'https://wiki.example.com' }]);
	});

	it('gives access through teams, and a denial beats it', async () => {
		const team = await call('POST', '/admin/teams', admin, {
			name: 'Frontend',
			memberIds: [mate.id],
		});
		expect(team.status).toBe(201);
		expect((await call('POST', '/admin/teams', admin, { name: 'frontend' })).status).toBe(409);
		const path = `/projects/${projectId}/access`;
		const before = await call('GET', path, owner.token);
		const grant = {
			members: [{ userId: owner.id, role: 'owner' }],
			teams: [{ teamId: field(team, 'id'), role: 'editor' }],
			deniedUserIds: [],
		};

		expect((await call('GET', `/projects/${projectId}`, mate.token)).status).toBe(403);
		const saved = await call('PUT', path, owner.token, grant, { 'if-match': before.etag });
		expect(saved.status).toBe(200);
		expect(
			(await call('PUT', path, owner.token, grant, { 'if-match': before.etag })).status,
		).toBe(412);
		expect(
			(
				await call(
					'PUT',
					path,
					owner.token,
					{ ...grant, members: [] },
					{ 'if-match': saved.etag },
				)
			).status,
		).toBeGreaterThan(399);
		expect(names(await call('GET', '/projects', mate.token))).toContain('Billing');
		expect((await call('GET', `${path}/me`, mate.token)).body['role']).toBe('editor');

		const denied = await call(
			'PUT',
			path,
			owner.token,
			{ ...grant, deniedUserIds: [mate.id] },
			{ 'if-match': saved.etag },
		);
		expect((await call('GET', `/projects/${projectId}`, mate.token)).status).toBe(403);
		expect(names(await call('GET', '/projects', mate.token))).not.toContain('Billing');
		await call('PUT', path, owner.token, grant, { 'if-match': denied.etag });
	});

	it('lists every project only for administrators who ask', async () => {
		expect(names(await call('GET', '/projects', admin))).not.toContain('Billing');
		expect(names(await call('GET', '/projects?scope=all', admin))).toContain('Billing');
		expect((await call('GET', '/projects?scope=all', mate.token)).status).toBe(403);
		expect((await call('GET', `/projects/${projectId}`, admin)).status).toBe(200);
	});

	it('keeps environment secrets to owners and encrypted at rest', async () => {
		const path = `/projects/${projectId}/environments`;
		const created = await call('POST', path, owner.token, {
			name: 'Production',
			variables: [{ key: 'API_KEY', value: 'hunter2-value', enabled: true, secret: true }],
		});
		expect(created.status).toBe(201);
		expect((await call('GET', path, mate.token)).status).toBe(403);
		expect(JSON.stringify((await call('GET', path, owner.token)).body)).not.toContain(
			'hunter2-value',
		);
		const one = `${path}/${field(created, 'id')}`;
		const reveal = () => call('GET', `${one}/variables/API_KEY`, owner.token);
		expect((await reveal()).body['value']).toBe('hunter2-value');

		// Editing without sending the secret keeps it.
		const edit = {
			name: 'Production',
			variables: [
				{ key: 'API_KEY', enabled: true, secret: true },
				{ key: 'baseUrl', value: 'https://x.example', enabled: true, secret: false },
			],
		};
		expect((await call('PUT', one, owner.token, edit)).status).toBe(428);
		const match = { 'if-match': field(created, 'etag') };
		expect((await call('PUT', one, owner.token, edit, match)).status).toBe(200);
		expect((await call('PUT', one, owner.token, edit, match)).status).toBe(412);
		expect((await reveal()).body['value']).toBe('hunter2-value');
		expect((await call('GET', `${one}/variables/API_KEY`, mate.token)).status).toBe(403);

		const database = app.get<SqlDatabase>(SQL_DATABASE, { strict: false });
		const stored = await database.all('SELECT value FROM api_environment_variables');
		expect(JSON.stringify(stored)).not.toContain('hunter2-value');
	});

	it('tells a mentioned person in their inbox', async () => {
		const note = await call('POST', `/projects/${projectId}/comments`, owner.token, {
			kind: 'api_operation',
			path: '/pay',
			method: 'POST',
			label: 'POST /pay',
			body: 'لطفاً ببین @رضامحمدی',
		});
		expect(note.status).toBe(201);
		const inbox = await call('GET', '/notifications', mate.token);
		expect(inbox.body['unreadCount']).toBe(1);
		expect(JSON.stringify(inbox.body)).toContain('comment.mention');
		await call('POST', '/notifications/read-all', mate.token);
		expect((await call('GET', '/notifications', mate.token)).body['unreadCount']).toBe(0);
	});

	it('records account and team changes in the instance audit trail', async () => {
		const trail = JSON.stringify(
			(await call('GET', '/admin/audit-events?pageSize=100', admin)).body,
		);
		for (const action of [
			'user.created',
			'team.created',
			'project.access_updated',
			'project.updated',
		]) {
			expect(trail).toContain(action);
		}
	});

	it('accepts real images as pictures and nothing else', async () => {
		const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
		const upload = (data: Buffer) =>
			call('PUT', '/auth/me/picture', mate.token, { data: data.toString('base64') });
		expect((await upload(Buffer.from('<svg onload=alert(1)>'))).status).toBeGreaterThan(399);
		expect((await upload(png)).status).toBe(204);
		const picture = await call('GET', `/users/${mate.id}/picture`, owner.token);
		expect(picture.headers.get('content-type')).toBe('image/png');
	});

	it('revokes sessions when a password is reset or an account deactivated', async () => {
		const temp = await account('temp@example.com', 'Temp');
		await call('PUT', `/admin/users/${temp.id}/password`, admin, {
			password: 'another-long-one',
		});
		expect((await call('GET', '/auth/me', temp.token)).status).toBe(401);
		await call('PATCH', `/admin/users/${temp.id}`, admin, { status: 'disabled' });
		const login = await call('POST', '/auth/login', '', {
			email: 'temp@example.com',
			password: 'another-long-one',
		});
		expect(login.status).toBe(401);
	});

	it('signs in through GitLab only from the browser that started, and never takes over accounts', async () => {
		const start = await call('GET', '/auth/gitlab', '');
		const cookie = start.headers.get('set-cookie')?.split(';')[0] ?? '';
		const state = new URL(start.headers.get('location') ?? '').searchParams.get('state') ?? '';
		const finish = async (code: string, headers: Record<string, string>) => {
			const reply = await call(
				'GET',
				`/auth/gitlab/callback?code=${code}&state=${state}`,
				'',
				undefined,
				headers,
			);
			return new URLSearchParams(reply.headers.get('location')?.split('#')[1]);
		};

		expect((await finish('newcomer', {})).get('error')).toContain('expired');
		const token = (await finish('newcomer', { cookie })).get('token') ?? '';
		expect((await call('GET', '/auth/me', token)).body['systemRole']).toBe('guest');
		const again = (await finish('newcomer', { cookie })).get('token') ?? '';
		expect((await call('GET', '/auth/me', again)).body['id']).toBe(
			(await call('GET', '/auth/me', token)).body['id'],
		);
		expect((await finish('owner', { cookie })).get('error')).toContain('already exists');
	});
});
