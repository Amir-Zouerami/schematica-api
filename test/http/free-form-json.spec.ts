import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { type HttpApp, startHttpApp, testPassword } from '../fixtures/http-app.fixture';

/** Names that mean something to JavaScript but are ordinary field names in an API. */
const awkward = {
	constructor: 'c',
	prototype: 'p',
	toString: 't',
	valueOf: 'v',
	hasOwnProperty: 'h',
};

const minimal = JSON.stringify({
	openapi: '3.1.0',
	info: { title: 't', version: '1' },
	paths: { '/a': { get: { responses: { 200: { description: 'ok' } } } } },
});

describe('free-form JSON sent to the API', () => {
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
		const preview = await importPreview('openapi-json', minimal);
		const diff = preview.body['diff'] as { summary: { applyPreconditionEtag: string } };
		await app.call(
			'POST',
			`${root}/imports/${String(preview.body['importJobId'])}/apply`,
			token,
			{ mode: 'replace' },
			{ 'if-match': diff.summary.applyPreconditionEtag },
		);
	});

	afterAll(() => app.close());

	const importPreview = (sourceFormat: string, content: string) =>
		app.call('POST', `${root}/imports/preview`, token, { sourceFormat, content });

	const current = () => app.call('GET', `${root}/api-document`, token);

	const addOperation = async (path: string, example: unknown) => {
		const before = await current();
		return app.call(
			'POST',
			`${root}/api-document/operations`,
			token,
			{
				method: 'post',
				path,
				rawOperation: {
					requestBody: { content: { 'application/json': { example } } },
					responses: { 200: { description: 'ok' } },
				},
			},
			{ 'if-match': before.etag },
		);
	};

	it('stores every field exactly as it was sent', async () => {
		const example = { ...awkward, nested: [{ ...awkward }] };

		expect((await addOperation('/words', example)).status).toBe(201);

		expect(JSON.stringify((await current()).body)).toContain(
			`"example":${JSON.stringify(example)}`,
		);
	});

	it('names a schema after any of them', async () => {
		for (const name of Object.keys(awkward)) {
			const before = await current();
			const saved = await app.call(
				'PUT',
				`${root}/api-document/components/schemas?name=${name}`,
				token,
				{ schema: { type: 'string' } },
				{ 'if-match': before.etag },
			);

			expect(saved.status, name).toBe(200);
		}
	});

	it('refuses __proto__ out loud instead of dropping it', async () => {
		const reply = await addOperation('/proto', JSON.parse('{"__proto__":1}'));

		expect(reply.status).toBe(400);
		expect(String(reply.body['message'])).toContain('__proto__');
	});

	it('refuses absurd nesting and self-references as bad input', async () => {
		let deep = '{"type":"string"}';
		for (let level = 0; level < 5_000; level += 1) deep = `{"items":${deep}}`;
		const nested = await importPreview(
			'openapi-json',
			minimal.replace('"paths"', `"x-deep":${deep},"paths"`),
		);
		const circular = await importPreview(
			'openapi-yaml',
			'openapi: 3.1.0\ninfo: {title: t, version: "1"}\npaths: {}\nx-a: &a\n  b: [*a, *a]\n',
		);

		for (const reply of [nested, circular]) {
			expect(reply.status).toBe(400);
			expect(JSON.stringify(reply.body)).toContain('nested too deeply');
		}
	});

	it('restores a backup sent back to it', async () => {
		const snapshot = (await app.call('GET', '/admin/state/snapshot', token)).body;

		const check = await app.call('POST', '/admin/state/restore', token, {
			snapshot,
			mode: 'merge',
			dryRun: true,
		});

		expect(check.status, JSON.stringify(check.body).slice(0, 600)).toBe(201);
		expect(check.body['valid'], JSON.stringify(check.body).slice(0, 600)).toBe(true);
	});
});
