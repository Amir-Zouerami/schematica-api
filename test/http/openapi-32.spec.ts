import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { type HttpApp, startHttpApp } from '../fixtures/http-app.fixture';

const document32 = {
	openapi: '3.2.0',
	info: { title: 'Search', version: '1.0.0' },
	tags: [{ name: 'Search', kind: 'nav' }],
	paths: {
		'/search': {
			query: {
				operationId: 'searchThings',
				summary: 'Search with a body',
				tags: ['Search'],
				requestBody: {
					content: {
						'application/json': {
							schema: { type: 'object' },
							example: { text: 'cat' },
						},
					},
				},
				responses: { '200': { description: 'Hits' } },
			},
			get: { summary: 'List', responses: { '200': { description: 'ok' } } },
		},
	},
};

describe('an OpenAPI 3.2 document, end to end', () => {
	let app: HttpApp;
	let token = '';
	let projectId = '';
	let etag = '';

	beforeAll(async () => {
		app = await startHttpApp();
		const first = await app.call('POST', '/auth/register', '', {
			email: 'admin@example.com',
			displayName: 'Admin',
			password: 'a-long-password',
		});
		token = String(first.body['accessToken']);
		const project = await app.call('POST', '/projects', token, {
			namespaceId: defaultNamespaceId,
			name: 'Search',
		});
		projectId = String(project.body['id']);
	});

	afterAll(() => app.close());

	const root = () => `/projects/${projectId}`;

	it('is imported as 3.2, with its QUERY operation counted', async () => {
		const preview = await app.call('POST', `${root()}/imports/preview`, token, {
			sourceFormat: 'openapi-json',
			content: JSON.stringify(document32),
		});
		expect(preview.status).toBe(201);
		expect(preview.body['summary']).toMatchObject({ openapiVersion: '3.2', operationCount: 2 });

		const applied = await app.call(
			'POST',
			`${root()}/imports/${String(preview.body['importJobId'])}/apply`,
			token,
			{ mode: 'replace' },
			{
				'if-match': (preview.body['diff'] as { summary: { applyPreconditionEtag: string } })
					.summary.applyPreconditionEtag,
			},
		);
		expect(applied.status).toBe(200);
		etag = applied.etag;
	});

	it('shows the QUERY operation in the documentation, like any other', async () => {
		const reply = await app.call(
			'GET',
			`${root()}/docs/operations/query?path=${encodeURIComponent('/search')}`,
			token,
		);

		expect(reply.status).toBe(200);
		expect(JSON.stringify(reply.body)).toContain('Search with a body');
	});

	it('lets a QUERY operation be edited: an example is added under its response', async () => {
		const reply = await app.call(
			'PUT',
			`${root()}/api-document/operation-responses/query/200/examples?path=${encodeURIComponent('/search')}`,
			token,
			{ mediaType: 'application/json', name: 'hits', value: { hits: [] } },
			{ 'if-match': etag },
		);

		expect(reply.status).toBe(200);
		const document = await app.call('GET', `${root()}/api-document`, token);
		const raw = document.body['rawDocument'] as {
			openapi: string;
			paths: Record<string, Record<string, unknown>>;
		};
		expect(raw.openapi).toBe('3.2.0');
		expect(JSON.stringify(raw.paths['/search']?.['query'])).toContain('hits');
	});

	it('exports the document as 3.2, and the QUERY request to Postman', async () => {
		const openapi = await app.call('POST', `${root()}/exports`, token, {
			format: 'openapi-json',
		});
		expect(openapi.status).toBe(201);
		expect(JSON.parse(String(openapi.body['content'])).openapi).toBe('3.2.0');

		const postman = await app.call('POST', `${root()}/exports`, token, {
			format: 'postman-collection',
		});
		interface Item {
			request?: { method: string };
			item?: Item[];
		}
		// Operations are grouped into a folder for each tag.
		const methods = (items: Item[]): string[] =>
			items.flatMap((item) =>
				item.item === undefined ? [item.request?.method ?? ''] : methods(item.item),
			);
		expect(methods(JSON.parse(String(postman.body['content'])).item as Item[]).sort()).toEqual([
			'GET',
			'QUERY',
		]);
	});

	it('makes a 3.1 project a 3.2 one when a QUERY operation is added to it in the editor', async () => {
		const project = await app.call('POST', '/projects', token, {
			namespaceId: defaultNamespaceId,
			name: 'Older',
		});
		const id = String(project.body['id']);
		const preview = await app.call('POST', `/projects/${id}/imports/preview`, token, {
			sourceFormat: 'openapi-json',
			content: JSON.stringify({
				openapi: '3.1.0',
				info: { title: 'Older', version: '1' },
				paths: { '/a': { get: { responses: { '200': { description: 'ok' } } } } },
			}),
		});
		const applied = await app.call(
			'POST',
			`/projects/${id}/imports/${String(preview.body['importJobId'])}/apply`,
			token,
			{ mode: 'replace' },
			{
				'if-match': (preview.body['diff'] as { summary: { applyPreconditionEtag: string } })
					.summary.applyPreconditionEtag,
			},
		);

		const created = await app.call(
			'POST',
			`/projects/${id}/api-document/operations`,
			token,
			{ path: '/search', method: 'query', summary: 'Search' },
			{ 'if-match': applied.etag },
		);

		expect(created.status).toBeLessThan(300);
		const document = await app.call('GET', `/projects/${id}/api-document`, token);
		expect(document.body['openapiVersion']).toBe('3.2');
		expect((document.body['rawDocument'] as { openapi: string }).openapi).toBe('3.2.0');
	});
});
