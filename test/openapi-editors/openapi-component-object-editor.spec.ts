import { describe, expect, it } from 'vitest';

import { OpenApiComponentObjectEditor } from '@/modules/api-components/domain/openapi-component-object-editor.service';

import { createOpenApiDocumentFixture } from '../fixtures/openapi-document.fixture';

/** Reusable component object tests cover OpenAPI components that are not schemas/examples/security. */
describe('OpenApiComponentObjectEditor', () => {
	it('upserts reusable parameters without dropping sibling component sections', () => {
		const editor = new OpenApiComponentObjectEditor();
		let document = editor.upsertComponentObject(createOpenApiDocumentFixture(), {
			kind: 'parameters',
			name: 'SearchQuery',
			rawComponent: {
				name: 'q',
				in: 'query',
				description: 'عبارت جستجو',
				schema: { type: 'string' },
				'x-origin': 'fixture',
			},
		});
		document = editor.upsertComponentObject(document, {
			kind: 'headers',
			name: 'TraceId',
			rawComponent: {
				description: 'شناسه ردگیری',
				schema: { type: 'string' },
			},
		});

		const parameters = editor.listComponentObjects(document, 'parameters');
		const parameter = editor.getComponentObject(document, 'parameters', 'SearchQuery');
		const header = editor.getComponentObject(document, 'headers', 'TraceId');

		expect(parameters.map((item) => item.name)).toEqual(['SearchQuery']);
		expect(parameter?.description).toBe('عبارت جستجو');
		expect(parameter?.rawComponent['x-origin']).toBe('fixture');
		expect(header?.description).toBe('شناسه ردگیری');
	});

	it('edits reusable request bodies and responses while preserving raw content examples', () => {
		const editor = new OpenApiComponentObjectEditor();
		let document = editor.upsertComponentObject(createOpenApiDocumentFixture(), {
			kind: 'request-bodies',
			name: 'CreateUserBody',
			rawComponent: {
				required: true,
				description: 'بدنه ساخت کاربر',
				content: {
					'application/json': {
						schema: { $ref: '#/components/schemas/User' },
						examples: {
							persian: { value: { name: 'سارا' } },
						},
					},
				},
			},
		});
		document = editor.upsertComponentObject(document, {
			kind: 'responses',
			name: 'ProblemResponse',
			rawComponent: {
				description: 'خطای استاندارد',
				content: {
					'application/json': {
						schema: { type: 'object' },
					},
				},
			},
		});
		document = editor.deleteComponentObject(document, 'responses', 'ProblemResponse');

		const requestBody = editor.getComponentObject(document, 'request-bodies', 'CreateUserBody');

		expect(requestBody?.required).toBe(true);
		expect(requestBody?.description).toBe('بدنه ساخت کاربر');
		expect(requestBody?.rawComponent).toMatchObject({
			content: {
				'application/json': {
					examples: {
						persian: { value: { name: 'سارا' } },
					},
				},
			},
		});
		expect(editor.getComponentObject(document, 'responses', 'ProblemResponse')).toBeNull();
	});

	it('edits reusable links callbacks and path-items as raw OpenAPI component objects', () => {
		const editor = new OpenApiComponentObjectEditor();
		let document = editor.upsertComponentObject(createOpenApiDocumentFixture(), {
			kind: 'links',
			name: 'UserOrders',
			rawComponent: {
				operationId: 'listOrders',
				parameters: { userId: '$response.body#/id' },
				description: 'سفارش‌های کاربر',
			},
		});
		document = editor.upsertComponentObject(document, {
			kind: 'callbacks',
			name: 'OrderEvents',
			rawComponent: {
				'{$request.body#/callbackUrl}': {
					post: {
						responses: { '200': { description: 'event accepted' } },
					},
				},
				'x-note': 'رویداد سفارش',
			},
		});
		document = editor.upsertComponentObject(document, {
			kind: 'path-items',
			name: 'UserPath',
			rawComponent: {
				get: {
					summary: 'دریافت کاربر',
					responses: { '200': { description: 'ok' } },
				},
			},
		});

		const link = editor.getComponentObject(document, 'links', 'UserOrders');
		const callback = editor.getComponentObject(document, 'callbacks', 'OrderEvents');
		const pathItem = editor.getComponentObject(document, 'path-items', 'UserPath');

		expect(link?.description).toBe('سفارش‌های کاربر');
		expect(callback?.rawComponent['x-note']).toBe('رویداد سفارش');
		expect(pathItem?.rawComponent).toMatchObject({ get: { summary: 'دریافت کاربر' } });
		expect(editor.listComponentObjects(document, 'callbacks').map((item) => item.name)).toEqual(
			['OrderEvents'],
		);
	});
});
