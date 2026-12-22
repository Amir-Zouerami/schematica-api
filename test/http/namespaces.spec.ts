import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { type HttpApp, type Reply, startHttpApp } from '../fixtures/http-app.fixture';

interface Person {
	readonly token: string;
	readonly id: string;
}

describe('namespaces over HTTP', () => {
	let app: HttpApp;
	let admin = '';
	let maker: Person;
	let reader: Person;
	let outsider: Person;
	let payments = '';
	let paymentsEtag = '';
	let projectId = '';

	beforeAll(async () => {
		app = await startHttpApp();
	});

	afterAll(() => app.close());

	const call: HttpApp['call'] = (...request) => app.call(...request);
	const field = (reply: Reply, name: string): string => String(reply.body[name]);
	const names = (reply: Reply): string[] =>
		(reply.body['items'] as unknown as { name: string }[]).map((item) => item.name);

	const account = async (email: string, displayName: string): Promise<Person> => {
		const password = 'a-long-password';
		const created = await call('POST', '/admin/users', admin, {
			email,
			displayName,
			password,
			systemRole: 'member',
		});
		const session = await call('POST', '/auth/login', '', { email, password });
		return { token: field(session, 'accessToken'), id: field(created, 'id') };
	};

	const project = (token: string, namespaceId: string, name: string) =>
		call('POST', '/projects', token, { namespaceId, name });

	it('starts with a default namespace anyone may create projects in', async () => {
		const first = await call('POST', '/auth/register', '', {
			email: 'admin@example.com',
			displayName: 'Admin',
			password: 'a-long-password',
		});
		admin = field(first, 'accessToken');
		maker = await account('maker@example.com', 'Maker');
		reader = await account('reader@example.com', 'Reader');
		outsider = await account('outsider@example.com', 'Outsider');

		const listed = await call('GET', '/namespaces', maker.token);
		expect(listed.body['items']).toEqual([
			expect.objectContaining({
				id: defaultNamespaceId,
				name: 'Default',
				canCreateProjects: true,
			}),
		]);
	});

	it('is managed by administrators only', async () => {
		expect((await call('POST', '/admin/namespaces', maker.token, { name: 'x' })).status).toBe(
			403,
		);
		expect((await call('GET', '/admin/namespaces', maker.token)).status).toBe(403);

		const created = await call('POST', '/admin/namespaces', admin, {
			name: 'Payments',
			description: 'Money movement',
			members: [
				{ userId: maker.id, role: 'editor' },
				{ userId: reader.id, role: 'viewer' },
			],
		});
		expect(created.status).toBe(201);
		payments = field(created, 'id');
		paymentsEtag = field(created, 'etag');

		const duplicate = await call('POST', '/admin/namespaces', admin, { name: 'payments' });
		expect(duplicate.status).toBe(409);
	});

	it('lets people create projects only where they hold an editor role or it is open', async () => {
		const seen = (await call('GET', '/namespaces', reader.token)).body['items'] as unknown as {
			name: string;
			canCreateProjects: boolean;
		}[];
		expect(seen.find((item) => item.name === 'Payments')?.canCreateProjects).toBe(false);

		expect((await project(reader.token, payments, 'Nope')).status).toBe(403);
		expect((await project(outsider.token, payments, 'Nope')).status).toBe(403);
		const made = await project(maker.token, payments, 'Billing');
		expect(made.status).toBe(201);
		projectId = field(made, 'id');
		expect(made.body['namespaceId']).toBe(payments);
	});

	it('keeps names unique within a namespace but not across them', async () => {
		expect((await project(maker.token, payments, 'billing')).status).toBe(409);
		expect((await project(maker.token, defaultNamespaceId, 'Billing')).status).toBe(201);

		const everything = await call('GET', '/projects?scope=all', admin);
		const placed = (everything.body['items'] as { namespaceId: string }[]).map(
			(item) => item.namespaceId,
		);
		// Two sample projects and Billing are in the default namespace, which sorts before Payments.
		expect(placed).toEqual([
			defaultNamespaceId,
			defaultNamespaceId,
			defaultNamespaceId,
			payments,
		]);
	});

	it('gives the namespace roles to every project inside it', async () => {
		const path = `/projects/${projectId}`;
		expect((await call('GET', `${path}/access/me`, reader.token)).body['role']).toBe('viewer');
		expect((await call('GET', path, reader.token)).status).toBe(200);
		expect(names(await call('GET', '/projects', reader.token))).toEqual(['Billing']);
		expect((await call('GET', path, outsider.token)).status).toBe(403);
	});

	it('shows project owners what the namespace gives, beneath the project list', async () => {
		const access = await call('GET', `/projects/${projectId}/access`, maker.token);
		expect(access.body['inherited']).toMatchObject({
			namespaceId: payments,
			namespaceName: 'Payments',
			members: [
				{ userId: maker.id, role: 'editor' },
				{ userId: reader.id, role: 'viewer' },
			].sort((left, right) => left.userId.localeCompare(right.userId)),
		});
	});

	it('lets a grant on the project replace the namespace role, lower or higher', async () => {
		const path = `/projects/${projectId}/access`;
		const current = await call('GET', path, maker.token);
		const members = current.body['members'] as { userId: string; role: string }[];

		const lowered = await call(
			'PUT',
			path,
			maker.token,
			{
				members: [...members, { userId: maker.id, role: 'owner' }].filter(
					(member, index, all) =>
						all.findIndex((other) => other.userId === member.userId) === index,
				),
				teams: [],
				deniedUserIds: [],
			},
			{ 'if-match': current.etag },
		);
		expect(lowered.status).toBe(200);

		const raised = await call(
			'PUT',
			path,
			maker.token,
			{
				members: [...members, { userId: reader.id, role: 'owner' }],
				teams: [],
				deniedUserIds: [],
			},
			{ 'if-match': lowered.etag },
		);
		expect(raised.status).toBe(200);
		expect(
			(await call('GET', `/projects/${projectId}/access/me`, reader.token)).body['role'],
		).toBe('owner');

		const lowerAgain = await call(
			'PUT',
			path,
			maker.token,
			{
				members: [...members, { userId: reader.id, role: 'owner' }].map((member) =>
					member.userId === reader.id ? { ...member, role: 'viewer' } : member,
				),
				teams: [],
				deniedUserIds: [],
			},
			{ 'if-match': raised.etag },
		);
		expect(lowerAgain.status).toBe(200);
	});

	it('lets a denial on the project beat the namespace', async () => {
		const path = `/projects/${projectId}/access`;
		const current = await call('GET', path, maker.token);
		const denied = await call(
			'PUT',
			path,
			maker.token,
			{
				members: current.body['members'],
				teams: [],
				deniedUserIds: [reader.id],
			},
			{ 'if-match': current.etag },
		);
		expect(denied.status).toBe(200);
		expect((await call('GET', `/projects/${projectId}`, reader.token)).status).toBe(403);
		expect(names(await call('GET', '/projects', reader.token))).toEqual([]);
	});

	it('lets only a project owner move a project, not an editor who inherits the right', async () => {
		const made = await project(admin, payments, 'Audit');
		expect(made.status).toBe(201);
		const refused = await call(
			'PATCH',
			`/projects/${field(made, 'id')}`,
			maker.token,
			{ namespaceId: defaultNamespaceId },
			{ 'if-match': field(made, 'etag') },
		);
		expect(refused.status).toBe(403);
	});

	it('moves a project only into a namespace the mover may create in', async () => {
		const fetched = await call('GET', `/projects/${projectId}`, maker.token);
		const other = await call('POST', '/admin/namespaces', admin, { name: 'Closed' });
		const refused = await call(
			'PATCH',
			`/projects/${projectId}`,
			maker.token,
			{ namespaceId: field(other, 'id') },
			{ 'if-match': field(fetched, 'etag') },
		);
		expect(refused.status).toBe(403);

		const moved = await call(
			'PATCH',
			`/projects/${projectId}`,
			maker.token,
			{ namespaceId: defaultNamespaceId },
			{ 'if-match': field(fetched, 'etag') },
		);
		// A project named Billing is already in the default namespace.
		expect(moved.status).toBe(409);
	});

	it('gives a team its role on every project in the namespace', async () => {
		const team = await call('POST', '/admin/teams', admin, {
			name: 'Auditors',
			memberIds: [outsider.id],
		});
		const granted = await call(
			'PATCH',
			`/admin/namespaces/${payments}`,
			admin,
			{ teams: [{ teamId: field(team, 'id'), role: 'viewer' }] },
			{ 'if-match': paymentsEtag },
		);
		expect(granted.status).toBe(200);
		paymentsEtag = field(granted, 'etag');

		expect(names(await call('GET', '/projects', outsider.token))).toEqual(['Audit', 'Billing']);
		expect(
			(await call('GET', `/projects/${projectId}/access/me`, outsider.token)).body['role'],
		).toBe('viewer');

		await call('DELETE', `/admin/teams/${field(team, 'id')}`, admin);
		expect(names(await call('GET', '/projects', outsider.token))).toEqual([]);
	});

	it('changes who inherits access when a project moves to another namespace', async () => {
		const open = await call('POST', '/admin/namespaces', admin, {
			name: 'Open',
			openCreation: true,
		});
		const fetched = await call('GET', `/projects/${projectId}`, maker.token);
		const moved = await call(
			'PATCH',
			`/projects/${projectId}`,
			maker.token,
			{ namespaceId: field(open, 'id'), name: 'Billing moved' },
			{ 'if-match': field(fetched, 'etag') },
		);
		expect(moved.status).toBe(200);
		expect(moved.body['namespaceId']).toBe(field(open, 'id'));

		const access = await call('GET', `/projects/${projectId}/access`, maker.token);
		expect(access.body['inherited']).toMatchObject({
			namespaceName: 'Open',
			members: [],
			teams: [],
		});
		// Audit is still in Payments, which Maker edits, and the moved project is theirs as its owner.
		expect(names(await call('GET', '/projects', maker.token)).sort()).toEqual(
			['Audit', 'Billing moved', 'Billing'].sort(),
		);
	});

	it('refuses to delete a namespace that still holds projects, or the default one', async () => {
		expect((await call('DELETE', `/admin/namespaces/${payments}`, admin)).status).toBe(409);
		expect(
			(await call('DELETE', `/admin/namespaces/${defaultNamespaceId}`, admin)).status,
		).toBe(409);
	});

	it('protects namespace edits with If-Match and deletes an empty one', async () => {
		const path = `/admin/namespaces/${payments}`;
		expect((await call('PATCH', path, admin, { name: 'Pay' })).status).toBe(428);
		expect(
			(await call('PATCH', path, admin, { name: 'Pay' }, { 'if-match': 'W/"namespace-1"' }))
				.status,
		).toBe(412);

		const listed = (await call('GET', '/admin/namespaces', admin)).body['items'] as {
			name: string;
			id: string;
		}[];
		const closed = listed.find((item) => item.name === 'Closed');
		expect((await call('DELETE', `/admin/namespaces/${closed?.id}`, admin)).status).toBe(204);
	});
});
