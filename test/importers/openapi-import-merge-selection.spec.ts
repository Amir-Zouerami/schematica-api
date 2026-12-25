import { describe, expect, it } from 'vitest';

import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { OpenApiImportMergeService } from '@/modules/imports/domain/services/openapi-import-merge.service';

import { createCurrentApiDocumentFixture } from '../fixtures/current-api-document.fixture';
import { readFixtureObject } from '../fixtures/openapi-document.fixture';

/** Selected import apply lets users review a diff and merge only approved OpenAPI entities. */
describe('OpenApiImportMergeService selection', () => {
	it('merges selected operations and schemas without clobbering unrelated metadata or paths', () => {
		const currentDocument = createCurrentApiDocumentFixture({
			document: {
				openapi: '3.1.0',
				info: { title: 'Current API', version: '1.0.0' },
				paths: {
					'/users/{id}': {
						get: {
							summary: 'Current get user',
							responses: { '200': { description: 'ok' } },
						},
					},
					'/health': {
						get: { summary: 'Health', responses: { '200': { description: 'ok' } } },
					},
				},
				components: {
					schemas: {
						User: { type: 'object', properties: { id: { type: 'string' } } },
					},
				},
			},
		});
		const incomingDocument = createCurrentApiDocumentFixture({
			title: 'Incoming API',
			document: {
				openapi: '3.1.0',
				info: { title: 'Incoming API', version: '2.0.0' },
				paths: {
					'/users/{id}': {
						get: {
							summary: 'Incoming get user',
							responses: { '200': { description: 'ok' } },
						},
					},
					'/orders': {
						parameters: [{ name: 'tenant', in: 'query', schema: { type: 'string' } }],
						post: {
							summary: 'Create order',
							responses: { '201': { description: 'created' } },
						},
						delete: {
							summary: 'Delete orders',
							responses: { '204': { description: 'deleted' } },
						},
					},
				},
				components: {
					schemas: {
						User: {
							type: 'object',
							properties: { id: { type: 'string' }, name: { type: 'string' } },
						},
						Order: { type: 'object', properties: { title: { type: 'string' } } },
					},
				},
			},
		});

		const merged = new OpenApiImportMergeService().buildNextDocument({
			current: currentDocument.document,
			incoming: incomingDocument.document,
			mode: 'merge',
			deleteMissing: false,
			selection: {
				operations: [{ path: '/orders', method: 'post' }],
				schemas: ['Order'],
			},
		});

		expect(readInfo(merged).title).toBe('Current API');
		expect(Object.keys(readObject(merged.paths)).sort()).toEqual([
			'/health',
			'/orders',
			'/users/{id}',
		]);
		expect(readObject(readObject(merged.paths)['/users/{id}']).get).toEqual(
			readObject(readObject(currentDocument.document.document.paths)['/users/{id}']).get,
		);
		const ordersPath = readObject(readObject(merged.paths)['/orders']);
		expect(ordersPath.post).toEqual(
			readObject(readObject(incomingDocument.document.document.paths)['/orders']).post,
		);
		expect(ordersPath.delete).toBeUndefined();
		expect(ordersPath.parameters).toEqual(
			readObject(readObject(incomingDocument.document.document.paths)['/orders']).parameters,
		);
		expect(Object.keys(readObject(readObject(merged.components).schemas)).sort()).toEqual([
			'Order',
			'User',
		]);
		expect(
			readObject(readObject(readObject(merged.components).schemas).User).properties,
		).toEqual(
			readObject(
				readObject(readObject(currentDocument.document.document.components).schemas).User,
			).properties,
		);
	});

	it('can merge selected metadata without importing unselected paths', () => {
		const currentDocument = createCurrentApiDocumentFixture();
		const incomingDocument = createCurrentApiDocumentFixture({
			title: 'API فارسی',
			document: {
				openapi: '3.1.0',
				info: { title: 'API فارسی', version: '9.0.0' },
				paths: { '/new': { get: { responses: { '200': { description: 'ok' } } } } },
			},
		});

		const merged = new OpenApiImportMergeService().buildNextDocument({
			current: currentDocument.document,
			incoming: incomingDocument.document,
			mode: 'merge',
			deleteMissing: false,
			selection: { includeMetadata: true },
		});

		expect(readInfo(merged).title).toBe('API فارسی');
		expect(readObject(merged.paths)['/new']).toBeUndefined();
	});

	it('merges selected reusable components beyond schemas and selected webhooks', () => {
		const currentDocument = createCurrentApiDocumentFixture({
			document: {
				openapi: '3.1.0',
				info: { title: 'Current API', version: '1.0.0' },
				paths: {},
				components: {
					securitySchemes: {
						LegacyKey: { type: 'apiKey', in: 'header', name: 'X-Legacy' },
					},
					responses: {
						LegacyError: { description: 'خطای قدیمی' },
					},
				},
				webhooks: {
					legacyWebhook: {
						post: { responses: { '200': { description: 'ok' } } },
					},
				},
			},
		});
		const incomingDocument = createCurrentApiDocumentFixture({
			document: {
				openapi: '3.1.0',
				info: { title: 'Incoming API', version: '2.0.0' },
				paths: {},
				components: {
					securitySchemes: {
						BearerAuth: { type: 'http', scheme: 'bearer', 'x-persian-note': 'توکن' },
					},
					responses: {
						SharedError: { description: 'خطای مشترک' },
						IgnoredError: { description: 'نباید اضافه شود' },
					},
				},
				webhooks: {
					orderCreated: {
						post: { responses: { '200': { description: 'accepted' } } },
					},
					ignoredWebhook: {
						post: { responses: { '200': { description: 'ignored' } } },
					},
				},
			},
		});

		const merged = new OpenApiImportMergeService().buildNextDocument({
			current: currentDocument.document,
			incoming: incomingDocument.document,
			mode: 'merge',
			deleteMissing: false,
			selection: {
				components: [
					{ kind: 'securitySchemes', name: 'BearerAuth' },
					{ kind: 'responses', name: 'SharedError' },
				],
				webhooks: ['orderCreated'],
			},
		});

		const components = readObject(merged.components);
		expect(Object.keys(readObject(components.securitySchemes)).sort()).toEqual([
			'BearerAuth',
			'LegacyKey',
		]);
		expect(
			readObject(readObject(components.securitySchemes).BearerAuth)['x-persian-note'],
		).toBe('توکن');
		expect(Object.keys(readObject(components.responses)).sort()).toEqual([
			'LegacyError',
			'SharedError',
		]);
		expect(
			readObject(readObject(components.responses).IgnoredError).description,
		).toBeUndefined();
		expect(Object.keys(readObject(merged.webhooks)).sort()).toEqual([
			'legacyWebhook',
			'orderCreated',
		]);
		expect(readObject(readObject(merged.webhooks).ignoredWebhook).post).toBeUndefined();
	});

	it('merges top-level webhooks in full merge mode and can delete missing webhooks', () => {
		const currentDocument = createCurrentApiDocumentFixture({
			document: {
				openapi: '3.1.0',
				info: { title: 'Current API', version: '1.0.0' },
				paths: {},
				webhooks: {
					legacyWebhook: {
						post: { responses: { '200': { description: 'legacy' } } },
					},
				},
			},
		});
		const incomingDocument = createCurrentApiDocumentFixture({
			document: {
				openapi: '3.1.0',
				info: { title: 'Incoming API', version: '2.0.0' },
				paths: {},
				webhooks: {
					orderCreated: {
						post: { responses: { '200': { description: 'accepted' } } },
					},
				},
			},
		});

		const merged = new OpenApiImportMergeService().buildNextDocument({
			current: currentDocument.document,
			incoming: incomingDocument.document,
			mode: 'merge',
			deleteMissing: true,
		});

		expect(Object.keys(readObject(merged.webhooks))).toEqual(['orderCreated']);
	});

	it('respects an explicit empty component selection when operations are selected', () => {
		const currentDocument = createCurrentApiDocumentFixture({
			document: {
				openapi: '3.1.0',
				info: { title: 'Current API', version: '1.0.0' },
				paths: {},
			},
		});
		const incomingDocument = createCurrentApiDocumentFixture({
			document: {
				openapi: '3.1.0',
				info: { title: 'Incoming API', version: '2.0.0' },
				paths: {
					'/orders': {
						post: {
							responses: { '201': { description: 'created' } },
						},
					},
				},
				components: {
					schemas: {
						Order: { type: 'object', properties: { id: { type: 'string' } } },
					},
				},
			},
		});

		const merged = new OpenApiImportMergeService().buildNextDocument({
			current: currentDocument.document,
			incoming: incomingDocument.document,
			mode: 'merge',
			deleteMissing: false,
			selection: {
				operations: [{ path: '/orders', method: 'post' }],
				components: [],
			},
		});

		expect(readObject(readObject(merged.paths)['/orders']).post).toBeDefined();
		expect(merged.components).toBeUndefined();
	});
});

function readInfo(document: OpenApiJsonObject): OpenApiJsonObject {
	return readFixtureObject(document.info);
}

function readObject(value: unknown): OpenApiJsonObject {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
	return value as OpenApiJsonObject;
}

describe('the version of a merged document', () => {
	const document = (openapi: string, paths: Record<string, unknown> = {}) =>
		createCurrentApiDocumentFixture({
			document: {
				openapi,
				info: { title: 'API', version: '1.0.0' },
				paths: {
					'/health': { get: { responses: { '200': { description: 'ok' } } } },
					...paths,
				},
			},
		}).document;
	const search = {
		'/search': { query: { responses: { '200': { description: 'hits' } } } },
	};
	const merge = (
		current: ReturnType<typeof document>,
		incoming: ReturnType<typeof document>,
		selection?: Parameters<OpenApiImportMergeService['buildNextDocument']>[0]['selection'],
	) =>
		new OpenApiImportMergeService().buildNextDocument({
			current,
			incoming,
			mode: 'merge',
			deleteMissing: false,
			...(selection === undefined ? {} : { selection }),
		}).openapi;

	it('becomes 3.2 when a 3.2 file is merged into a 3.1 document', () => {
		expect(merge(document('3.1.0'), document('3.2.0', search))).toBe('3.2.0');
	});

	it('stays 3.2 when an older file is merged into a 3.2 document', () => {
		expect(merge(document('3.2.0', search), document('3.1.0'))).toBe('3.2.0');
		expect(merge(document('3.1.0'), document('3.0.3'))).toBe('3.1.0');
	});

	it('becomes 3.2 when a selected import brings a QUERY operation, though it leaves the metadata', () => {
		expect(
			merge(document('3.1.0'), document('3.2.0', search), {
				operations: [{ path: '/search', method: 'query' }],
			}),
		).toBe('3.2.0');
		expect(
			merge(document('3.1.0'), document('3.2.0', search), {
				operations: [{ path: '/health', method: 'get' }],
			}),
		).toBe('3.1.0');
	});
});
