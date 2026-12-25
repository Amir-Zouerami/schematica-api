import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { type HttpApp, type Reply, startHttpApp } from '../fixtures/http-app.fixture';
import { tapaArchive } from '../fixtures/tapa-archive.fixture';

describe('importing a TAPA archive over HTTP', () => {
	let app: HttpApp;
	let owner = '';
	let editor = { token: '', id: '' };
	let projectId = '';

	beforeAll(async () => {
		app = await startHttpApp();
		const first = await app.call('POST', '/auth/register', '', {
			email: 'owner@example.com',
			displayName: 'Owner',
			password: 'a-long-password',
		});
		owner = String(first.body['accessToken']);
		const created = await app.call('POST', '/admin/users', owner, {
			email: 'editor@example.com',
			displayName: 'Editor',
			password: 'a-long-password',
			systemRole: 'member',
		});
		const session = await app.call('POST', '/auth/login', '', {
			email: 'editor@example.com',
			password: 'a-long-password',
		});
		editor = { token: String(session.body['accessToken']), id: String(created.body['id']) };
		const project = await app.call('POST', '/projects', owner, {
			namespaceId: defaultNamespaceId,
			name: 'Pet Shop',
		});
		projectId = String(project.body['id']);
		const access = await app.call('GET', `/projects/${projectId}/access`, owner);
		await app.call(
			'PUT',
			`/projects/${projectId}/access`,
			owner,
			{
				members: [
					...(access.body['members'] as object[]),
					{ userId: editor.id, role: 'editor' },
				],
				teams: [],
				deniedUserIds: [],
			},
			{ 'if-match': String(access.body['etag']) },
		);
	});

	afterAll(() => app.close());

	const preview = (token: string, content: object = tapaArchive()): Promise<Reply> =>
		app.call('POST', `/projects/${projectId}/imports/preview`, token, {
			sourceFormat: 'tapa-archive',
			content: JSON.stringify(content),
		});

	const apply = (token: string, previewed: Reply): Promise<Reply> =>
		app.call(
			'POST',
			`/projects/${projectId}/imports/${String(previewed.body['importJobId'])}/apply`,
			token,
			{ mode: 'replace' },
			{
				'if-match': (
					previewed.body['diff'] as { summary: { applyPreconditionEtag: string } }
				).summary.applyPreconditionEtag,
			},
		);

	const environments = async (): Promise<{ id: string; name: string }[]> =>
		(await app.call('GET', `/projects/${projectId}/environments`, owner)).body['items'] as {
			id: string;
			name: string;
		}[];

	it('says a project holds no operations until a document is imported', async () => {
		const listed = await app.call('GET', '/projects', owner);
		const items = listed.body['items'] as { id: string; operationCount: number }[];

		expect(items.find((item) => item.id === projectId)?.operationCount).toBe(0);
		expect(
			(await app.call('GET', `/projects/${projectId}`, owner)).body['operationCount'],
		).toBe(0);
	});

	it('lists the TAPA archive among the formats a project can import', async () => {
		const formats = await app.call('GET', `/projects/${projectId}/imports/formats`, owner);

		expect(formats.body['formats']).toContain('tapa-archive');
	});

	it('previews the operations, the warnings and the environments it carries', async () => {
		const reply = await preview(owner);

		expect(reply.status).toBe(201);
		expect(reply.body['summary']).toMatchObject({
			title: 'Pet Shop',
			operationCount: 8,
			openapiVersion: '3.2',
		});
		expect(reply.body['environments']).toEqual([
			{ name: 'Staging', variableCount: 3, secretCount: 2 },
			{ name: 'Pet Shop variables', variableCount: 2, secretCount: 0 },
		]);
		const codes = (reply.body['warnings'] as { code: string }[]).map((w) => w.code);
		expect(codes).toContain('TAPA_SCRIPTS_NOT_IMPORTED');
	});

	it('leaves the environments out for an editor, and says why', async () => {
		const reply = await preview(editor.token);
		const applied = await apply(editor.token, reply);

		expect(applied.status).toBe(200);
		expect(applied.body['environments']).toEqual({
			created: [],
			skipped: [
				{
					name: 'Staging',
					reason: 'Only an owner of the project can create environments.',
				},
				{
					name: 'Pet Shop variables',
					reason: 'Only an owner of the project can create environments.',
				},
			],
		});
		expect(await environments()).toEqual([]);
	});

	it('creates the environments for an owner, secrets without their values', async () => {
		const reply = await preview(owner);
		const applied = await apply(owner, reply);

		expect(applied.body['environments']).toEqual({
			created: ['Staging', 'Pet Shop variables'],
			skipped: [],
		});
		const staging = (await environments()).find((entry) => entry.name === 'Staging');
		const key = await app.call(
			'GET',
			`/projects/${projectId}/environments/${staging?.id}/variables/apiKey`,
			owner,
		);
		expect(key.body['value']).toBe('');
	});

	it('does not make an environment twice, and says it was already there', async () => {
		const reply = await preview(owner);
		const applied = await apply(owner, reply);

		expect(applied.body['environments']).toEqual({
			created: [],
			skipped: [
				{
					name: 'Staging',
					reason: 'The project already has an environment with this name.',
				},
				{
					name: 'Pet Shop variables',
					reason: 'The project already has an environment with this name.',
				},
			],
		});
	});

	it('refuses a file that is not an archive with a message that says what to do', async () => {
		const reply = await preview(owner, { info: { name: 'Postman' }, item: [] });

		expect(reply.status).toBe(400);
		expect(String(reply.body['message'])).toContain('Export → TAPA archive');
	});

	it('counts the operations of the imported document in the project list and the project', async () => {
		const listed = await app.call('GET', '/projects', owner);
		const items = listed.body['items'] as { id: string; operationCount: number }[];

		expect(items.find((item) => item.id === projectId)?.operationCount).toBe(8);
		expect(
			(await app.call('GET', `/projects/${projectId}`, owner)).body['operationCount'],
		).toBe(8);
	});
});
