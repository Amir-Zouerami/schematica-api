import { describe, expect, it } from 'vitest';

import type { OpenApiDocumentState } from '@/modules/openapi-core/domain/types/openapi-document-state.interface';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

function createPersianDocsFixture(): OpenApiDocumentState {
	const document: OpenApiJsonObject = {
		openapi: '3.1.0',
		info: {
			title: 'API فارسی',
			version: '1.0.0',
			description: 'مستندات کاربران',
		},
		servers: [{ url: 'https://api.example.com', description: 'محیط تولید' }],
		tags: [{ name: 'کاربران', description: 'عملیات مربوط به کاربران' }],
		webhooks: {
			newPet: {
				post: {
					summary: 'ثبت وبهوک حیوان جدید',
					responses: { '200': { description: 'ok' } },
				},
			},
		},
		paths: {
			'/جستجو': {
				get: {
					operationId: 'searchUsers',
					summary: 'جستجوی کاربران',
					tags: ['کاربران'],
					security: [{ BearerAuth: [] }],
					parameters: [
						{
							name: 'نام',
							in: 'query',
							schema: { type: 'string' },
						},
					],
					callbacks: {
						'{$request.body#/callbackUrl}': {
							'/events': {
								post: { responses: { '200': { description: 'ok' } } },
							},
						},
					},
					responses: {
						'200': {
							description: 'فهرست کاربران',
							headers: {
								'X-Request-Id': { description: 'شناسه درخواست' },
							},
							links: {
								nextSearch: { operationId: 'searchUsers' },
							},
							content: {
								'application/json': {
									schema: { $ref: '#/components/schemas/کاربر' },
									examples: {
										موفق: { value: [{ نام: 'امیر' }] },
									},
								},
							},
						},
					},
				},
			},
		},
		components: {
			securitySchemes: {
				BearerAuth: {
					type: 'http',
					scheme: 'bearer',
					description: 'توکن دسترسی',
				},
			},
			responses: {
				خطای_عمومی: {
					description: 'خطای مشترک',
				},
			},
			schemas: {
				کاربر: {
					type: 'object',
					description: 'مدل کاربر',
					properties: {
						نام: { type: 'string' },
					},
					required: ['نام'],
				},
			},
		},
	};

	return {
		title: 'API فارسی',
		version: '1.0.0',
		openapiVersion: '3.1.0',
		pathCount: 1,
		operationCount: 1,
		schemaCount: 1,
		document,
	};
}

describe('OpenApiDocsViewer', () => {
	it('builds docs navigation and search for Persian paths, tags, params, and schemas', () => {
		const viewer = new OpenApiDocsViewer();
		const fixture = createPersianDocsFixture();

		const overview = viewer.buildOverview(fixture);
		const operation = viewer.getOperation(fixture, '/جستجو', 'get');
		const schema = viewer.getSchema(fixture, 'کاربر');
		const components = viewer.listComponents(fixture);
		const securitySchemes = viewer.listComponentsByKind(fixture, 'securitySchemes');
		const securityScheme = viewer.getComponent(fixture, 'securitySchemes', 'BearerAuth');
		const webhooks = viewer.listWebhooks(fixture);
		const webhook = viewer.getWebhook(fixture, 'newPet');
		const search = viewer.search(fixture, 'توکن', 10);

		expect(overview.groups[0]?.name).toBe('کاربران');
		expect(overview.webhookCount).toBe(1);
		expect(overview.componentCount).toBe(3);
		expect(components.groups.map((group) => group.kind)).toEqual([
			'schemas',
			'responses',
			'securitySchemes',
		]);
		expect(securitySchemes.items[0]?.name).toBe('BearerAuth');
		expect(securityScheme.referencedByOperations).toEqual(['GET /جستجو']);
		expect(webhooks[0]?.name).toBe('newPet');
		expect(webhook.operations[0]?.summary).toBe('ثبت وبهوک حیوان جدید');
		expect(operation.parameters[0]?.name).toBe('نام');
		expect(operation.callbackNames).toEqual(['{$request.body#/callbackUrl}']);
		expect(operation.responses[0]?.exampleNames).toContain('موفق');
		expect(operation.responses[0]?.headerNames).toEqual(['X-Request-Id']);
		expect(operation.responses[0]?.linkNames).toEqual(['nextSearch']);
		expect(schema.referencedByOperations).toContain('GET /جستجو');
		expect(search.results.some((result) => result.componentName === 'BearerAuth')).toBe(true);
	});
});
